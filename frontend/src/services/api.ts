import axios from "axios";

// One shared Axios instance for the whole app.
// withCredentials = send the login cookie with every request.
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 20000, // a stuck request fails after 20 seconds instead of spinning forever
});

// Turns any error into a message we can show the user.
export const getErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    if (err.code === "ECONNABORTED")
      return "The server took too long to answer. Please try again.";
    return (
      err.response?.data?.message ??
      "Cannot reach the server. Check your connection."
    );
  }
  return "Something went wrong";
};
