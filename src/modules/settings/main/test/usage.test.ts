import {it,expect,vi} from 'vitest'
import {reportDailyOpen,setUsageStatistics,usageStatistics} from '../usage'
it('does not send upstream usage data',async()=>{
const spy=vi.spyOn(globalThis,'fetch')
try{setUsageStatistics(true);await reportDailyOpen();expect(usageStatistics().available).toBe(false);expect(spy).not.toHaveBeenCalled()}finally{spy.mockRestore()}
})
