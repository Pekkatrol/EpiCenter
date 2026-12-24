import { Router } from 'express';
import { loginWithMicrosoft } from '../controllers/auth.controller';

const router = Router();

router.post('/microsoft', loginWithMicrosoft);

export default router;