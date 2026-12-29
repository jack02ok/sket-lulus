/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthGuard } from './components/AuthGuard';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Students } from './pages/Students';
import { Settings } from './pages/Settings';
import { PrintSKL } from './pages/PrintSKL';
import { PrintTranscript } from './pages/PrintTranscript';
import { PrintSKNR } from './pages/PrintSKNR';
import { PrintSK } from './pages/PrintSK';
import { BulkPrint } from './pages/BulkPrint';
import { BulkPrintTranscript } from './pages/BulkPrintTranscript';
import { BulkPrintSKNR } from './pages/BulkPrintSKNR';
import { PrintSKNPD } from './pages/PrintSKNPD';
import { BulkPrintSKNPD } from './pages/BulkPrintSKNPD';

import { BulkPrintEnvelope } from './pages/BulkPrintEnvelope';
import { PrintEnvelope } from './pages/PrintEnvelope';
import { PrintGoodConduct } from './pages/PrintGoodConduct';
import { BulkPrintGoodConduct } from './pages/BulkPrintGoodConduct';
import { VerifySKL } from './pages/Verify';
import { Updates } from './pages/Updates';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './components/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          {/* Public verification route bypassing AuthGuard */}
          <Route path="/verify/:userId/:studentId" element={<VerifySKL />} />
          <Route path="/verify/:token" element={<VerifySKL />} />

          {/* All other routes are protected */}
          <Route path="/*" element={
            <AuthGuard>
              <Routes>
                <Route path="/" element={<Layout><Dashboard /></Layout>} />
                <Route path="/students" element={<Layout><Students /></Layout>} />
                <Route path="/settings" element={<Layout><Settings /></Layout>} />
                <Route path="/updates" element={<Layout><Updates /></Layout>} />
                <Route path="/print-skl/:id" element={<Layout><PrintSKL /></Layout>} />
                <Route path="/print-transcript/:id" element={<Layout><PrintTranscript /></Layout>} />
                <Route path="/print-sknr/:id" element={<Layout><PrintSKNR /></Layout>} />
                <Route path="/print-sknpd/:id" element={<Layout><PrintSKNPD /></Layout>} />
                 <Route path="/print-sk" element={<Layout><PrintSK /></Layout>} />
                <Route path="/print-envelope/:id" element={<Layout><PrintEnvelope /></Layout>} />
                <Route path="/bulk-print" element={<Layout><BulkPrint /></Layout>} />
                <Route path="/bulk-print-transcript" element={<Layout><BulkPrintTranscript /></Layout>} />
                <Route path="/bulk-print-sknr" element={<Layout><BulkPrintSKNR /></Layout>} />
                <Route path="/bulk-print-sknpd" element={<Layout><BulkPrintSKNPD /></Layout>} />
                <Route path="/bulk-print-envelope" element={<Layout><BulkPrintEnvelope /></Layout>} />
                <Route path="/bulk-print-skkb" element={<Layout><BulkPrintGoodConduct /></Layout>} />
                <Route path="/print/skl/:id" element={<PrintSKL />} />
                <Route path="/print/transcript/:id" element={<PrintTranscript />} />
                <Route path="/print/sknr/:id" element={<PrintSKNR />} />
                <Route path="/print/sknpd/:id" element={<PrintSKNPD />} />
                <Route path="/print/sk-kasek" element={<PrintSK />} />
                <Route path="/print/envelope/:id" element={<PrintEnvelope />} />
                <Route path="/print/skkb/:id" element={<PrintGoodConduct />} />
                <Route path="/print/bulk" element={<BulkPrint />} />
                <Route path="/print/transcript-bulk" element={<BulkPrintTranscript />} />
                <Route path="/print/sknr-bulk" element={<BulkPrintSKNR />} />
                <Route path="/print/sknpd-bulk" element={<BulkPrintSKNPD />} />
                <Route path="/print/envelope-bulk" element={<BulkPrintEnvelope />} />
                <Route path="/print/skkb-bulk" element={<BulkPrintGoodConduct />} />
              </Routes>
            </AuthGuard>
          } />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
