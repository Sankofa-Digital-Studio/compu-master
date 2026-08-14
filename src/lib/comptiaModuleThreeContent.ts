export type ComptiaModuleThreeLeak = "POST_STAGE" | "COMPATIBILITY_GATES" | "ONE_CHANGE_RULE" | "FIRMWARE_VS_OS";
export const comptiaModuleThreePublic = {
 code:"A+ 220-1201 M03", title:"Trace the component ecosystem", objective:"Use symptom evidence, five compatibility gates, minimal configuration, and one-change testing before replacement.",
 gates:["Physical fit","Electrical connection","Platform support","Firmware detection","Operating-system configuration"], reflectionLabels:["Known","Inferred","Guessed"] as const,
 scenarios:[
  {id:"no-post",prompt:"After a GPU and RAM upgrade, a desktop powers on and fans spin, but has no image and no confirmed POST. What is the safest first diagnostic direction?",choices:[{id:"isolate",label:"Verify monitor path, power, RAM/GPU seating, POST indicators, then use minimal configuration"},{id:"os",label:"Reinstall the operating system"},{id:"format",label:"Format the boot drive"},{id:"replace",label:"Replace the motherboard immediately"}]},
  {id:"firmware-drive",prompt:"A SATA SSD appears in UEFI but not in File Explorer. Which compatibility gate should be checked next?",choices:[{id:"physical",label:"Physical fit and socket key"},{id:"electrical",label:"Power-supply wattage"},{id:"firmware",label:"Firmware detection"},{id:"os",label:"Operating-system disk, partition, volume, and driver configuration"}]}
 ]
} as const;
