const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
    createBouquet,
    getAllBouquets,
    getBouquetById,
    updateBouquet,
    deleteBouquet
} = require("../controllers/bouquetController");
const {
    validateBouquetCreate,
    validateBouquetUpdate,
    validateIdParam
} = require("../validators/requestValidators");

// Checkpoint 4: CRUD works only when logged in
router.use(authMiddleware);

router.post("/", validateBouquetCreate, createBouquet);
router.get("/", getAllBouquets);
router.get("/:id", validateIdParam, getBouquetById);
router.put("/:id", validateIdParam, validateBouquetUpdate, updateBouquet);
router.delete("/:id", validateIdParam, deleteBouquet);

module.exports = router;
