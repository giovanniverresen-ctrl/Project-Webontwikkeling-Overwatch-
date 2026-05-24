import express from "express";
import { setActivePage } from "./middleware/setActivePage";
import session from "./middleware/session";
import { secureMiddleware } from "./middleware/secureMiddleware";
import { flashMiddleware } from "./middleware/flashMiddleware";
import {homepageRouter} from "./routers/homepageRouter";
import {overviewCharactersRouter} from "./routers/overviewCharactersRouter";
import {overviewRegionsRouter} from "./routers/overviewRegionsRouter";
import { detailPaginaCharacterRouter } from "./routers/detailPaginaCharacter";
import { detailPageRegionRouter } from "./routers/detailPageRegions";
import { updateCharacterRouter } from "./routers/updateRouter";
import { deleteCharacterRouter } from "./routers/deleteRouters";
import { loginRouter } from "./routers/loginRouters";
import path from "path";
import { getCharacters, getRegions, getCharacterById, getRegionById, connect, updateCharacter } from "./mongoDatabase";
import { envConfig } from "./config";

const app = express();
const port = envConfig.port;
app.set("view engine", "ejs");
app.set('views', path.join(__dirname, "views"));
app.set("port", port);

// werken met body met postman //
app.use(express.json());
// werken met body met formulier //
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(setActivePage);
app.use(session);
app.use(flashMiddleware);

// homepage pagina via rooter klaar //
app.use("/", homepageRouter());

// Login pagina via router (moet vóór de beveiligde routes staan!) //
app.use("/", loginRouter());

// --- ALLE BEVEILIGDE ROUTES HIERONDER --- //
app.use(secureMiddleware);

// Overview(Characterrs) pagina via router// 
app.use("/", overviewCharactersRouter());
// Overview(Regions) pagina via router //
app.use("/", overviewRegionsRouter());
// Detailpagina(Character) via router //
app.use("/overview", detailPaginaCharacterRouter());
// Detailpagina(region) via router //
app.use("/overview2", detailPageRegionRouter());
//
app.use("/overview", updateCharacterRouter());
//
app.use("/overview", deleteCharacterRouter());
// detailc pagina renderen als ze op de naam van de region drukken op overview //



// detailc pagina renderen als ze op de naam van de character drukken op overview //




app.listen(app.get("port"), async() => {
    await connect();
    console.log(`[server]: Server is running at http://localhost:${port}/overview`);
});