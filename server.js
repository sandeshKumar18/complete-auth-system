// start the server & connect with db

import app from "./src/app.js";
import connectDB from "./src/config/database.js";

connectDB();
app.listen(3000, () => {
    console.log("Server is running on PORT 3000");
})