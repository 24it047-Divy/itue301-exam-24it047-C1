import NodeCache from "node-cache";

// 60-second TTL cache for GET /api/v1/doctors
export const doctorsCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
