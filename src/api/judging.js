import { request } from './auth';

export const judging = (id, path = '', options) => request('/api/events/' + id + '/judging' + path, options);
export const judge = (path, options) => request('/api/judge' + path, options);
export const post = (body) => ({ method: 'POST', body });
