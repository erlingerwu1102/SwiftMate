// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { testClient, sleep, resetSystem } from '../utils'
import fs from 'fs'
import path from 'path'

// 测试配置：建议演示时设为 30s 验证，决赛改为 3600000 (1小时)
const TEST_DURATION_MS = 36000; 
const REPORT_PATH = path.resolve(process.cwd(), 'stability_minute_report.csv');

describe('⏳ SwiftMate 稳定性循环试验 (自动化报告版)', () => {
  
  const statsMap = new Map<number, {
    timestamp: string,
    attempts: number,
    success: number,
    safety: number,
    errors: number,
    totalLatency: number
  }>();

  it(`I-05: 稳定性接力试验 (分分钟 CSV 输出)`, async () => {
    const startTime = Date.now();
    const endTime = startTime + TEST_DURATION_MS;
    
    console.log(`\n🚀 [Stability] 试验启动...`);

    try {
      while (Date.now() < endTime) {
        const now = Date.now();
        const currentMinute = Math.floor((now - startTime) / 60000) + 1;

        if (!statsMap.has(currentMinute)) {
          statsMap.set(currentMinute, {
            timestamp: new Date(now).toLocaleTimeString(),
            attempts: 0, success: 0, safety: 0, errors: 0, totalLatency: 0
          });
        }

        const minuteData = statsMap.get(currentMinute)!;
        minuteData.attempts++;
        const reqStart = Date.now();

        try {
          // --- 修正点：路径中移除重复的 /api/v2 ---
          // 因为 testClient 已包含 /api/v2 前缀
          await testClient.post('/dynamics/identification/set-params', {
            trajectory_range: 15, trajectory_speed: 50
          });
          
          await sleep(60); // 避让限流

          const res: any = await testClient.post('/dynamics/identification/start');
          const code = res.code || res.status;
          
          minuteData.totalLatency += (Date.now() - reqStart);

          // 判定逻辑
          if (code === 200) {
            minuteData.success++;
            await sleep(1000); 
            await testClient.post('/dynamics/identification/stop');
          } 
          else if ([400, 423, 401, 429].includes(code)) {
            minuteData.safety++;
          } else {
            console.warn(`\n⚠️ 收到非预期状态码: ${code}`);
            minuteData.errors++;
          }
        } catch (e: any) {
          const status = e.response?.status || e.code;
          // 只要是业务定义的拦截码，都视为系统稳定运行
          if ([400, 423, 401, 429].includes(status)) {
            minuteData.safety++;
          } else {
            console.error(`\n❌ 请求彻底失败: ${status}`);
            minuteData.errors++;
            await resetSystem(); 
          }
        }
        
        process.stdout.write(`\r[T+${Math.floor((Date.now() - startTime)/1000)}s] Min ${currentMinute} | Valid: ${minuteData.success + minuteData.safety} | Errors: ${minuteData.errors} `);
        await sleep(100); 
      }
    } finally {
      console.log(`\n\n📊 [Final] 正在导出记录...`);
      let csvContent = 'Minute,Timestamp,Attempts,Success(200),Safety(4xx),Errors,AvgLatency_ms\n';
      statsMap.forEach((d, min) => {
        const avg = d.attempts > 0 ? (d.totalLatency / d.attempts).toFixed(1) : 0;
        csvContent += `${min},${d.timestamp},${d.attempts},${d.success},${d.safety},${d.errors},${avg}\n`;
      });
      fs.writeFileSync(REPORT_PATH, csvContent, 'utf-8');
      console.log(`✅ 报告已生成: ${REPORT_PATH}`);
    }

    const totalValid = Array.from(statsMap.values()).reduce((sum, d) => sum + d.success + d.safety, 0);
    expect(totalValid).toBeGreaterThan(0);

  }, TEST_DURATION_MS + 60000); // 增加 60s 宽限期
});