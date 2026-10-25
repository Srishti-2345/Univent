require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes"); 
const userRoutes = require("./routes/userRoutes");  

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors()); 
app.use("/api/auth", authRoutes);    
app.use("/api/users", userRoutes);                

app.get("/", (req, res) => {
    res.send("Express server is running!");
});

connectDB();

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});