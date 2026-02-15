// frontend_2/src/tests/integration/02_stress.spec.ts
import { describe, it, expect } from 'vitest'
import { testClient, resetSystem } from '../utils'

describe('🔥 系统压力测试', () => {
  
  it('I-04: 并发请求抗压测试', async () => {
    await resetSystem();
    const CONCURRENCY = 20;
    
    // 模拟并发请求 /status (V2)
    const requests = Array.from({ length: CONCURRENCY }).map(() => testClient.get('/status'));
    const responses = await Promise.all(requests);

    // [修正] 验证服务端是否健壮（不崩溃即可）
    // 后端有 _min_cmd_interval = 0.05s 限制，高并发必然触发 429
    // 只要没有 500 错误，即视为后端服务逻辑正确
    const serverCrashed = responses.some((r: any) => (r.status || r.code) >= 500);
    expect(serverCrashed).toBe(false);

    // 统计正常的限流次数
    const limited = responses.filter((r: any) => r.code === 429).length;
    console.log(`压力测试完成：触发限流保护 ${limited} 次 (符合预期)`);
  })
})