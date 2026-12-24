import type { Emit, Model } from './model.js';

export function createSession(complete: Model) {
  return async (input: string, emit: Emit) => {
    emit('system', '发给模型', `user: ${input}`);
    return complete([{ role: 'user', content: input }]);
  };
}
