// Middleware barrel exports
export { authMiddleware, getAuthContext, requireAuth, requireFounder, requireStaff, requireDivision, requireDivisionHead, validateLocalSingleUserConfig, isLocalSingleUserMode, getLocalBindAddress, isLocalSingleUserModeEnabled, getLocalSingleUserBindAddress } from './authentication.js';
export { errorHandler, asyncHandler, ValidationError, AuthorizationError, NotFoundError, ConflictError } from './error-handler.js';
export type { ApiError } from './error-handler.js';