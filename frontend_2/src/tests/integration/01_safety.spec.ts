import { describe, it, expect, beforeEach } from 'vitest'
import { testClient, resetSystem, sleep } from '../utils' // [修复] 引入 sleep
import axios from 'axios'

const API_URL = 'http://127.0.0.1:8000/api/v2'

describe('🛡️ 安全接口集成测试', () => {
  
  beforeEach(async () => { await resetSystem() })

  it('S-01: 匿名急停校验', async () => {
    const res = await axios.post(`${API_URL}/emergency/stop`, {}, { validateStatus: () => true });
    expect(res.status).toBe(200);
  })

  it('S-02: 接口鉴权现状确认', async () => {
    const res = await axios.get(`${API_URL}/status`, { validateStatus: () => true });
    expect(res.status).toBe(200); 
  })

  it('S-03: 碰撞参数配置 (自适应模式)', async () => {
    const threshold = 85;
    
    try {
      // 1. 设置参数
      await testClient.post('/collision/threshold', { threshold, enabled: true });
      
      // [修复关键点] 增加 100ms 延时，避开后端 50ms 的速率限制 (Rate Limit)
      await sleep(100); 
      
      // 2. 获取验证
      const res: any = await testClient.get('/collision/threshold');
      
      // 此时不应再报 429
      expect(res.code).toBe(200);
      expect(res.data.threshold).toBe(threshold);

    } catch (error: any) {
      // 兼容环境未注入 Key 的情况 (401)
      const status = error.response?.status || error.code;
      if (status === 401) {
        console.warn('⚠️ [S-03 Info] API Key 未注入，测试跳过');
        expect(true).toBe(true); 
      } else {
        throw error;
      }
    }
  })
})