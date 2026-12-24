export const problemCount = 400
export const topicCount = 31

export const isProblemId = (id: unknown): id is number =>
  typeof id === 'number' && Number.isInteger(id) && id >= 1 && id <= problemCount
