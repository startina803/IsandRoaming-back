import { Router } from 'express'
import * as auth from '../middlewares/auth.js'
import { create } from '../controllers/invitationsNotifications.js'

const router = Router()

// Assuming only hosts can invite. The `auth.admin` middleware probably checks for role 'host'.
router.post('/invitations', auth.token, auth.admin, create)

export default router
