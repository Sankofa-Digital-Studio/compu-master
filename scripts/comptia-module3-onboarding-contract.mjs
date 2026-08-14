import fs from "node:fs";
import path from "node:path";
const read=(file)=>fs.readFileSync(path.join(process.cwd(),file),"utf8");
const server=read("src/lib/comptiaModuleThree.ts"), content=read("src/lib/comptiaModuleThreeContent.ts"), route=read("src/app/api/comptia/module-three/route.ts"), mission=read("src/components/ComptiaModuleThreeMission.tsx"), guide=read("docs/comptia-module3-lecturer-guide.md");
for(const token of ["ONE_CHANGE_RULE","POST_STAGE","FIRMWARE_VS_OS"]) if(!server.includes(token)) throw new Error(`server missing ${token}`);
if(!server.includes('import "server-only"')) throw new Error("Module 3 answer key must be server-only");
if(content.includes("correct:")) throw new Error("Module 3 public content exposes answers");
for(const token of ["checkRateLimit","isSameOriginWrite","integrityTag"]) if(!route.includes(token)) throw new Error(`route missing ${token}`);
for(const token of ["Checking reasoning","progressbar"]) if(!mission.includes(token)) throw new Error(`mission missing ${token}`);
for(const token of ["Known","Inferred","Guessed"]) if(!content.includes(token)) throw new Error(`content missing ${token}`);
for(const token of ["POST_STAGE","FIRMWARE_VS_OS","Marking and leakage protocol"]) if(!guide.includes(token)) throw new Error(`guide missing ${token}`);
console.log("CompTIA Module 3 onboarding contract passed.");


