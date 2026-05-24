import { Characters, Regions, User } from "./type";
import { envConfig } from "./config";
import { Collection, MongoClient, ObjectId} from "mongodb";
import bcrypt from "bcrypt";

export const url = `${envConfig.mongoUrlFirstPart}${envConfig.mongoUser}:${envConfig.mongoPassword}${envConfig.mongoUrlLastPart}`;
const client = new MongoClient(url);

const db = client.db("Project-Webontwikkeling-Overwatch");
const charactersCollection : Collection<Characters> = db.collection("Characters");
const regionsCollection : Collection<Regions> = db.collection("Region");
const usersCollection : Collection<User> = db.collection("Login-Express");

async function dataCharacters(): Promise<Characters[]>{
    try {
        const urlCharacters: string = "https://raw.githubusercontent.com/giovanniverresen-ctrl/Dataset-Project-WebOntwikkeling/refs/heads/main/Dateset-Project/json/Characters.json"
        const responseCharacters = await fetch(urlCharacters);

        if (!responseCharacters.ok){
            throw new Error(`HTTP fout opgetreden ==> Status ${responseCharacters.status}`);
        }

        // Zet de data om naar JSON en vertel TypeScript wat het type is //
        const dataCharacters: Characters[] = await responseCharacters.json();
        return dataCharacters;
    }
    catch(error:any) {
        console.error(`Er ging iets mis bij het inlezen van de data.`, error);
        return error;
        // return [] 
    }
}

export async function dataRegions(): Promise<Regions[]> {
    try {
        const urlRegions: string = "https://raw.githubusercontent.com/giovanniverresen-ctrl/Dataset-Project-WebOntwikkeling/refs/heads/main/Dateset-Project/json/Regions.json"
        const responseRegions = await fetch(urlRegions);

        if (!responseRegions.ok){
            throw new Error(`HTTP fout opgetreden ==> Status ${responseRegions.status}`);
        }

        const dataRegions: Regions[] = await responseRegions.json();
        return dataRegions;
    } 
    catch (error:any) {
        console.error(`Er ging iets mis bij het inlezen van de data.`, error);
        return error;
        // return [] 
    }
}

export async function createInitialUser(){
    const saltRounds: number = 10;
    if (await usersCollection.countDocuments() > 0) {
        return;
    }
    const adminUsername: string | undefined = envConfig.adminUsername;
    const adminPassword: string  | undefined = envConfig.adminPassword;
    const userUsername: string | undefined = envConfig.userUsername;
    const userPassword: string | undefined = envConfig.userPassword;

    if (adminUsername === undefined || adminPassword == undefined) {
        throw new Error("Admin username or password is missing in the environment!")
    }
    if (userUsername === undefined || userPassword == undefined) {
        throw new Error("User username or password is missing in the environment!")
    }
    const hashedAdminPassword = await bcrypt.hash(adminPassword, saltRounds);
    const hashedUserPassword = await bcrypt.hash(userPassword, saltRounds);
    await usersCollection.insertMany([
        {
            username: adminUsername,
            password: hashedAdminPassword,
            role: "ADMIN"
        },
        {
            username: userUsername,
            password: hashedUserPassword,
            role: "USER"
        }
    ])
}

export async function connect() {
    try {
        await client.connect();
        await seed();
        console.log(`Connected to MongoDb!`);
        process.on("connected", exit);
    } catch (error) {
        console.error(`MongoDb connection error`,error);
    }
}

async function exit() {
    try {
        await client.close();
        console.log(`Disconnected from MongoDb!`);
    } catch (error) {
        console.error(`MongoDb disconnection error`, error);
    }
    process.exit(0);

}

async function seed() {
    try {
        let countCharacters = await charactersCollection.countDocuments();
        let countRegions = await regionsCollection.countDocuments();

        if (countCharacters > 0 || countRegions > 0) {
            console.log(`⚠️ Opruimen gestart... Gevonden: ${countRegions} regions en ${countCharacters} characters.`);

            // verwijder alles //
            await charactersCollection.deleteMany({});
            await regionsCollection.deleteMany({});
            console.log("Old date succesfully removed!");
        }
        else {
            console.log("Database was already empty. Nothing to cleanup!");
        }

        countCharacters = await charactersCollection.countDocuments();
        countRegions = await regionsCollection.countDocuments();


        if (countCharacters === 0 || countRegions ===0) {
            console.log("Database is empty, filling with data!");

            const characters = await dataCharacters();
            const regions = await dataRegions();

            if (characters || regions) {
                await charactersCollection.insertMany(characters);
                await regionsCollection.insertMany(regions);
            }
            else {
                console.log("Datebase was not empty");
            }
            await createInitialUser();
        }
    } catch (error) {
        console.error("Error while seeding the database!",error);
    }
}

export async function getCharacters(): Promise<Characters[]>{
    return await charactersCollection.find().toArray();
}

export async function getRegions(): Promise<Regions[]> {
    return await regionsCollection.find().toArray();
}

export async function getCharacterById(id: string): Promise<Characters> {
    const characterById = await charactersCollection.findOne({id : id});

    if (!characterById) {
        throw new Error(`Character with id ${id} not found!`)
    }

    return characterById;
}

export async function getRegionById(id: string): Promise<Regions> {
    const regionById = await regionsCollection.findOne({id : id});

    if (!regionById) {
        throw new Error(`Region with id ${id} not found!`)
    }

    return regionById;
}

export async function updateCharacter(id : string,character: Partial<Characters>) {
    try {
        const result = await charactersCollection.updateOne(
            {id: id}, 
            {$set: character}
    );
        return result;
    } catch (error) {
        console.error(`fout in de database bij updating character`);
        throw error;
    }
}

export async function deleteCharacter(id: string){
    try {
        return await charactersCollection.deleteOne({id: id});
    } catch (error) {
        console.error(`fout in de database bij deleting character`);
        throw error;
    }
    
}

export async function login(username: string, password: string){
        if (username === "" || password === "") {
            throw new Error("Username or password is required");
        }
        const user: User | null = await usersCollection.findOne<User>({username: username});
        if (user){
            if (await bcrypt.compare(password, user.password!)) {
                return user;
            } else {
                throw new Error("Incorrect password");
            }
        } else {
            throw new Error("User not found");
        } 
}
    
export async function register(username: string, password: string){
    if (username === "" || password === "") {
        throw new Error("Vul een gebruikersnaam en wachtwoord in.");
    }
    
    // Controleer of de gebruiker al bestaat
    const existingUser = await usersCollection.findOne({username: username});
    if (existingUser) {
        throw new Error("Deze gebruikersnaam bestaat al. Kies een andere.");
    }

    // Wachtwoord veilig hashen en de gebruiker opslaan (standaard als USER)
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    await usersCollection.insertOne({
        username: username,
        password: hashedPassword,
        role: "USER"
    });
}
