export function usageStatistics(){return {enabled:false,available:false}}
export function setUsageStatistics(_enabled:boolean){return usageStatistics()}
export async function reportDailyOpen():Promise<void>{}
