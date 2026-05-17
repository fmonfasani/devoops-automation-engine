import { config } from '../config';
import { query } from '../db';
import { Workflow, Execution, ExecutionLog, Action, ExecutionStatus } from '../engine/types';

function getDelay(strategy: string, attempt: number, delaySeconds: number): number {
  switch (strategy) {
    case 'exponential':
      return delaySeconds * Math.pow(2, attempt - 1);
    case 'linear':
      return delaySeconds * attempt;
    default:
      return delaySeconds;
  }
}

export async function executeWorkflow(execution: Execution) {
  const workflowResult = await query(
    'SELECT * FROM workflows WHERE id = $1',
    [execution.workflow_id]
  );
  const workflow = workflowResult.rows[0] as Workflow | undefined;
  if (!workflow) {
    throw new Error(`Workflow ${execution.workflow_id} not found`);
  }

  const actionsResult = await query(
    'SELECT * FROM workflow_actions WHERE workflow_id = $1 ORDER BY action_order',
    [execution.workflow_id]
  );
  const actions = actionsResult.rows as Action[];

  await query(
    'UPDATE executions SET status = $1, started_at = NOW() WHERE id = $2',
    ['running', execution.id]
  );

  let overallOutput: Record<string, unknown> = {};

  for (const action of actions) {
    const logId = crypto.randomUUID();
    const actionStartedAt = new Date().toISOString();

    try {
      await query(
        `INSERT INTO execution_logs (id, execution_id, workflow_id, action_id, action_name, action_order, status, input, attempt, started_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'running', $7, $8, NOW())`,
        [logId, execution.id, execution.workflow_id, action.id, action.name, action.order, JSON.stringify(action.config), execution.attempts]
      );

      const output = await executeAction(action, execution);
      overallOutput[action.name] = output;

      await query(
        `UPDATE execution_logs SET status = 'success', output = $1, completed_at = NOW() WHERE id = $2`,
        [JSON.stringify(output), logId]
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      await query(
        `UPDATE execution_logs SET status = 'failed', error = $1, completed_at = NOW() WHERE id = $2`,
        [errorMessage, logId]
      );

      const retryPolicy = workflow.retry_policy || {};
      const maxAttempts = (retryPolicy as { max_attempts?: number }).max_attempts || 1;
      const attempt = execution.attempts || 0;

      if (attempt < maxAttempts) {
        const delay = getDelay(
          (retryPolicy as { strategy?: string }).strategy || 'exponential',
          attempt,
          (retryPolicy as { delay_seconds?: number }).delay_seconds || 10
        );

        await query(
          `UPDATE executions SET status = 'pending', attempts = $1, error = $2 WHERE id = $3`,
          [attempt + 1, errorMessage, execution.id]
        );

        await new Promise(resolve => setTimeout(resolve, delay * 1000));

        return executeWorkflow({
          ...execution,
          attempts: attempt + 1,
        });
      }

      await query(
        `UPDATE executions SET status = 'failed', error = $1, output = $2, completed_at = NOW(), attempts = $3 WHERE id = $4`,
        [errorMessage, JSON.stringify(overallOutput), attempt + 1, execution.id]
      );

      return;
    }
  }

  await query(
    `UPDATE executions SET status = 'success', output = $1, completed_at = NOW() WHERE id = $2`,
    [JSON.stringify(overallOutput), execution.id]
  );
}

function executeAction(
  action: Action,
  execution: Execution
): Promise<Record<string, unknown>> {
  switch (action.type) {
    case 'http':
    case 'webhook':
      return executeHttpAction(action);
    case 'core_api':
      return executeCoreApiAction(action);
    default:
      return Promise.resolve({ skipped: true, reason: `Unsupported action type: ${action.type}` });
  }
}

async function executeHttpAction(action: Action): Promise<Record<string, unknown>> {
  const { url, method, headers, body } = action.config as {
    url: string;
    method: string;
    headers?: Record<string, string>;
    body?: Record<string, unknown>;
  };

  const response = await fetch(url, {
    method: method.toUpperCase(),
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const responseBody = await response.text();

  return {
    status: response.status,
    body: responseBody,
  };
}

async function executeCoreApiAction(action: Action): Promise<Record<string, unknown>> {
  const { endpoint, method, body } = action.config as {
    endpoint: string;
    method: string;
    body?: Record<string, unknown>;
  };

  const url = `${config.core.url}${endpoint}`;

  const response = await fetch(url, {
    method: method.toUpperCase(),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.core.token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const responseBody = await response.text();

  return {
    status: response.status,
    body: responseBody,
  };
}
