import { registerAs } from '@nestjs/config';

export default registerAs('jira', () => ({
  url: process.env.JIRA_URL,
  email: process.env.JIRA_EMAIL,
  apiToken: process.env.JIRA_API_TOKEN,
}));

