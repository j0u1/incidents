export function useApi() {
  const config = useRuntimeConfig();
  const headers = import.meta.server ? useRequestHeaders(["cookie"]) : undefined;

  return $fetch.create({
    baseURL: config.public.authBaseURL,
    credentials: "include",
    headers,
  });
}
