import { Router, Request, Response } from 'express';
import { query } from '../../db';
import { v4 as uuid } from 'uuid';
import { enqueue } from '../../queue';
import { Execution } from '../../engine/types';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const { workflow_id, status, limit } = req.query;
  let sql = 'SELECT * FROM executions WHERE 1=1';
  const params: unknown[] = [];

  if (workflow_id) {
    params.push(workflow_id);
    sql += ` AND workflow_id = $${params.length}`;
  }
  if (status) {
    params.push(status);
    sql += ` AND status = $${params.length}`;
  }
  sql += ' ORDER BY created_at DESC';
  if (limit) {
    params.push(parseInt(limit as string, 10));
    sql += ` LIMIT $${params.length}`;
  }

  const result = await query(sql, params);
  res.json(result.rows);
});

router.get('/:id', async (req: Request, res: Response) => {
  const execution = await query('SELECT * FROM executions WHERE id = $1', [req.params.id]);
  if (execution.rows.length === 0) return res.status(404).json({ message: 'Execution not found' });

  const logs = await query(
    'SELECT * FROM execution_logs WHERE execution_id = $1 ORDER BY action_order, attempt',
    [req.params.id]
  );

  res.json({ ...execution.rows[0], logs: logs.rows });
});

router.post('/trigger', async (req: Request, res: Response) => {
  const { workflow_id, trigger_event, input } = req.body;

  const workflow = await query('SELECT * FROM workflows WHERE id = $1 AND is_active = true', [workflow_id]);
  if (workflow.rows.length === 0) return res.status(404).json({ message: 'Active workflow not found' });

  const retryPolicy = workflow.rows[0].retry_policy || {};

  const execution: Execution = {
    id: uuid(),
    workflow_id,
    status: 'pending',
    trigger_event,
    input: input || {},
    output: {},
    attempts: 0,
    max_attempts: (retryPolicy as { max_attempts?: number }).max_attempts || 1,
    created_at: new Date().toISOString(),
  };

  await query(
    `INSERT INTO executions (id, workflow_id, status, trigger_event, input, max_attempts)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [execution.id, workflow_id, 'pending', trigger_event, JSON.stringify(input || {}), execution.max_attempts]
  );

  await enqueue(execution);

  res.status(201).json(execution);
});

router.get('/:id/logs', async (req: Request, res: Response) => {
  const logs = await query(
    'SELECT * FROM execution_logs WHERE execution_id = $1 ORDER BY created_at ASC',
    [req.params.id]
  );
  res.json(logs.rows);
});

export default router;
