import axios from "axios";

// One shared Axios instance for the whole app.
// withCredentials = send the login cookie with every request.
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Turns any error into a message we can show the user.
export const getErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message ?? "Cannot reach the server. Is the backend running?";
  }
  return "Something went wrong";
};