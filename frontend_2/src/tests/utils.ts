import service from '../utils/request'
import axios from 'axios'

export const BASE_URL = 'http://127.0.0.1:8000'
export const API_PREFIX = '/api/v2'

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export const testClient = service 


export const resetSystem = async () => {
  try {
    const config = {
      headers: { 'X-API-Key': 'swiftmate' }, // 尝试携带密钥
      validateStatus: () => true // 防止 axios 抛出异常
    };
    // 1. 紧急停止 (设计为匿名可访问，理论上总是成功)
    await axios.post(`${BASE_URL}/api/v2/emergency/stop`, {}, { validateStatus: () => true });
    
    // 2. 错误重置 (受保护接口，若无 Key 会返 401，我们静默忽略)
    await axios.post(`${BASE_URL}/api/v2/reset`, {}, config);
    
    await sleep(300);
  } catch (e) {
  }
}
