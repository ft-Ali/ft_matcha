import { asyncHandler } from '../utils/ApiError.js';
import { discoverProfiles } from '../services/discover.service.js';

export const searchHandler = asyncHandler(async (req, res) => {
  const result = await discoverProfiles(req.userId, req.query);
  res.json(result);
});
