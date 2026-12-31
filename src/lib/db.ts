import Database from "better-sqlite3";
import seed from "../../data/seed.json"

export function createDb(path = "qucikops.db"){
    const db = new Database(path);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");

    db.exec(`
        CREATE TABLE IF NOT EXISTS agents (
            id TEXT PRIMARY KEY ,
            name TEXT NOT NULL,
            skills TEXT NOT NULL,    
            capacityPoints INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS requests (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            priority INTEGER NOT NULL CHECK(priority IN (1, 2, 3)),
            createdAt TEXT NOT NULL,
            skill TEXT NOT NULL,
            effortPoints INTEGER NOT NULL,
            assignedAgentId TEXT REFERENCES agents(id),
            unassignedReason TEXT
        );
    `); 
    
    seedIFEmpty(db);
    return db;
}

function seedIFEmpty(db: Database.Database){
    const { count } = db.prepare("SELECT COUNT(*) as count FROM agents").get() as {count: number};
    if (count>0) return;

    const insertAgent = db.prepare("INSERT INTO agents VALUES(@id, @name, @skills, @capacityPoints)");
    const insertRequest = db.prepare("INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints) VALUES (@id, @title, @priority, @createdAt, @skill, @effortPoints) ");
    

    db.transaction(()=>{
        for (const a of seed.agents){
            insertAgent.run({ ...a, skills: JSON.stringify(a.skills)});
        }
        for (const r of seed.requests){
            insertRequest.run(r);
        }
    })();
}