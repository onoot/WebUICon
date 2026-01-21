import axios from "axios";

const createInstance = (baseURL) => {
  const instance = axios.create({
    baseURL,
    withCredentials: true,
  });

  return instance;
};

export const $host = createInstance(process.env.REACT_APP_API_URL);

export const $authHost = createInstance(process.env.REACT_APP_API_URL);

$authHost.interceptors.request.use(
  (config) => {
    const token = getCookie('token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const $propsHost = createInstance('');

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}