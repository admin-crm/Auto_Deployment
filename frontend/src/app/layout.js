import './globals.css';
import AuthProvider from '@/components/AuthProvider';

export const metadata = {
  title: 'DeployMaster - Deployment Management',
  description: 'AI-assisted deployment management system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}