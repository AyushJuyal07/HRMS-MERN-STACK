import Employee from '../models/Employee.js';


export const createEmployee = async (req, res) => {
  try {
    const {
      name,
      email,
      phoneNumber,
      position,
      department,
      joiningDate,
      task
    } = req.body;

    if (![name, email, phoneNumber, position, department, joiningDate].every(value => typeof value === 'string' && value.trim()) || !/^\S+@\S+\.\S+$/.test(email) || Number.isNaN(Date.parse(joiningDate))) {
      return res.status(400).json({ message: 'Provide valid employee details' });
    }

    const profileUrl = '';

    const today = new Date();

    const newEmployee = new Employee({
      name,
      email,
      phoneNumber,
      position,
      department,
      joiningDate,
      profileUrl,
      task: task || '--',
      attendanceStatus: [{ date: today, status: 'Present' }]
    });

    await newEmployee.save();
    res.status(201).json({ message: 'Employee added successfully', employee: newEmployee });
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid employee data' });
    res.status(500).json({ message: 'Error creating employee' });
  }
};


export const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    res.status(200).json(employees);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching employees' });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid employee id' });
    const allowed = ['name', 'email', 'phoneNumber', 'position', 'department', 'joiningDate', 'task', 'profileUrl'];
    const updateFields = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    if (!Object.keys(updateFields).length) return res.status(400).json({ message: 'No valid employee fields provided' });

    const updatedEmployee = await Employee.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!updatedEmployee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee updated successfully', employee: updatedEmployee });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: 'Invalid employee data' });
    res.status(500).json({ message: 'Error updating employee' });
  }
};

export const deleteEmployee = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid employee id' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await employee.deleteOne();
    res.status(200).json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting employee' });
  }
};


export const markTodayAttendance = async (req, res) => {
  const attendanceMap = req.body; // { employeeId: "Present" | "Absent" }
  const timezone = process.env.BUSINESS_TIME_ZONE || 'Asia/Kolkata';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  try {
    if (!attendanceMap || typeof attendanceMap !== 'object' || Array.isArray(attendanceMap) || Object.keys(attendanceMap).length > 500) {
      return res.status(400).json({ message: 'Attendance must be an object with at most 500 employees' });
    }
    const employeeIds = Object.keys(attendanceMap);
    if (employeeIds.some(id => !/^[a-f\d]{24}$/i.test(id)) || Object.values(attendanceMap).some(status => !['Present', 'Absent'].includes(status))) {
      return res.status(400).json({ message: 'Invalid employee id or attendance status' });
    }

    const employees = await Employee.find({ _id: { $in: employeeIds } });
    if (employees.length !== employeeIds.length) return res.status(404).json({ message: 'One or more employees were not found' });
    const now = new Date();
    const operations = employees.map(employee => {
      const attendanceStatus = [...employee.attendanceStatus];
      const existingIndex = attendanceStatus.findIndex(entry => new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(entry.date) === today);
      if (existingIndex >= 0) attendanceStatus[existingIndex].status = attendanceMap[String(employee._id)];
      else attendanceStatus.push({ date: now, status: attendanceMap[String(employee._id)] });
      return { updateOne: { filter: { _id: employee._id }, update: { $set: { attendanceStatus } } } };
    });
    if (operations.length) await Employee.bulkWrite(operations, { ordered: true });

    return res.status(200).json({ message: 'Attendance marked successfully' });
  } catch (err) {
    console.error('Error in markTodayAttendance:', err);
    return res.status(500).json({ message: 'Error marking attendance', error: err.message });
  }
};


