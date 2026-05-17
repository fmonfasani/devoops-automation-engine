import { Router, Request, Response } from 'express';
import { query } from '../../db';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const result = await query(
    'SELECT * FROM workflows ORDER BY created_at DESC'
  );
  res.json(result.rows);
});

router.get('/:id', async (req: Request, res: Response) => {
  const result = await query('SELECT * FROM workflows WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ message: 'Workflow not found' });
  res.json(result.rows[0]);
});

router.post('/', async (req: Request, res: Response) => {
  const { name, description, organization_id, team_id, trigger, actions, retry_policy, is_active } = req.body;

  const id = uuid();
  const workflow = await query(
    `INSERT INTO workflows (id, name, description, organization_id, team_id, trigger_type, trigger_config, retry_policy, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [id, name, description, organization_id, team_id, trigger?.type, JSON.stringify(trigger?.config || {}), JSON.stringify(retry_policy || {}), is_active ?? true]
  );

  if (actions && Array.isArray(actions)) {
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      await query(
        `INSERT INTO workflow_actions (id, workflow_id, name, action_type, action_order, action_config, condition_expr)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [uuid(), id, action.name, action.type, i, JSON.stringify(action.config || {}), action.condition]
      );
    }
  }

  res.status(201).json(workflow.rows[0]);
});

router.put('/:id', async (req: Request, res: Response) => {
  const { name, description, is_active } = req.body;
  const result = await query(
    `UPDATE workflows SET name = COALESCE($1, name), description = COALESCE($2, description), is_active = COALESCE($3, is_active), updated_at = NOW()
     WHERE id = $4 RETURNING *`,
    [name, description, is_active, req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ message: 'Workflow not found' });
  res.json(result.rows[0]);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const result = await query('DELETE FROM workflows WHERE id = $1 RETURNING id', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ message: 'Workflow not found' });
  res.json({ message: 'Workflow deleted' });
});

export default router;
