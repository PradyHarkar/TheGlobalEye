const awsExports = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || 'us-east-1_placeholder',
      userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || 'placeholder',
      loginWith: { email: true }
    }
  }
};
export default awsExports;
