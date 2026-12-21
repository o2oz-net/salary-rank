import { Route, Routes } from 'react-router-dom';
import { CalculatorPage } from './pages/CalculatorPage';
import { DistributionPage } from './pages/DistributionPage';
import { HomePage } from './pages/HomePage';
import { JobChangePage } from './pages/JobChangePage';
import { LeaguePage } from './pages/LeaguePage';
import { MonthlyPage } from './pages/MonthlyPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ResultPage } from './pages/ResultPage';
import { SharePage } from './pages/SharePage';
import { SubmitPage } from './pages/SubmitPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/submit" element={<SubmitPage />} />
      <Route path="/result" element={<ResultPage />} />
      <Route path="/share" element={<SharePage />} />
      <Route path="/distribution" element={<DistributionPage />} />
      <Route path="/league" element={<LeaguePage />} />
      <Route path="/job-change" element={<JobChangePage />} />
      <Route path="/calculator" element={<CalculatorPage />} />
      <Route path="/monthly" element={<MonthlyPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
}
