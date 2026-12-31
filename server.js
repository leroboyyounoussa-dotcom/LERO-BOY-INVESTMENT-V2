require("dotenv").config();
const app = require("./app");
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`LERO BOY INVESTMENT V2 écoute sur le port ${port}`));
