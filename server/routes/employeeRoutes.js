import express from 'express';
import { createEmployee, getEmployees, deleteEmployee, updateEmployee, markTodayAttendance } from '../controllers/employeeController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, requireRole('HR'));
router.get('/get', getEmployees);
router.post('/create', createEmployee);
router.patch('/update/:id', updateEmployee);
router.delete('/:id', deleteEmployee);
router.post('/mark-today-attendance', markTodayAttendance);

export default router;
