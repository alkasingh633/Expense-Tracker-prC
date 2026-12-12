export function getHomeRedirect(
  isAuthenticated: boolean,
): "/dashboard" | "/login" {
  return isAuthenticated ? "/dashboard" : "/login";
}
