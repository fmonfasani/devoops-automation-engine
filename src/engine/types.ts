export type TriggerType = 'webhook' | 'schedule' | 'event';
export type ActionType = 'webhook' | 'http' | 'core_api' | 'script' | 'agent';
export type ExecutionStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled';
export type RetryStrategy = 'fixed' | 'exponential' | 'linear';

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  organization_id?: string;
  team_id?: string;
  trigger: Trigger;
  actions: Action[];
  retry_policy?: RetryPolicy;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Trigger {
  type: TriggerType;
  config: WebhookTriggerConfig | ScheduleTriggerConfig | EventTriggerConfig;
}

export interface WebhookTriggerConfig {
  url?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
}

export interface ScheduleTriggerConfig {
  cron: string;
  timezone?: string;
}

export interface EventTriggerConfig {
  event: string;
  filters?: Record<string, string>;
}

export interface Action {
  id: string;
  type: ActionType;
  name: string;
  order: number;
  config: WebhookActionConfig | CoreApiActionConfig | AgentActionConfig;
  condition?: string;
}

export interface WebhookActionConfig {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
}

export interface CoreApiActionConfig {
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: Record<string, unknown>;
}

export interface AgentActionConfig {
  agent: string;
  command: string;
  args?: string[];
}

export interface RetryPolicy {
  strategy: RetryStrategy;
  max_attempts: number;
  delay_seconds: number;
}

export interface Execution {
  id: string;
  workflow_id: string;
  status: ExecutionStatus;
  trigger_event?: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
  attempts: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface ExecutionLog {
  id: string;
  execution_id: string;
  action_id: string;
  action_name: string;
  status: ExecutionStatus;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
  attempt: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}
