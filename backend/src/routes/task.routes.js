const express = require("express");
const {
  createTask, getTasks, getTask, updateTask, deleteTask,
} = require("../controllers/task.controller");
const { validateTask, validateId } = require("../middleware/validate.middleware");

const router = express.Router();

router.post("/", validateTask, createTask);
router.get("/", getTasks);
router.get("/:id", validateId, getTask);
router.put("/:id", validateId, validateTask, updateTask);
router.patch("/:id", validateId, validateTask, updateTask);
router.delete("/:id", validateId, deleteTask);

module.exports = router;
