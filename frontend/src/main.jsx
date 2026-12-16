import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/dm-sans/wght.css';
import './styles.css';
import { SessionProvider } from './lib/session';
import { Shell } from './components/shell';
import { Login } from './pages/login';
import { Overview } from './pages/overview';
import { Patients, PatientProfile } from './pages/patients';
import { Appointments, AppointmentDetail } from './pages/appointments';
import { Doctors } from './pages/doctors';
import { Admissions } from './pages/admissions';
import { StayDetail } from './pages/invoice';
import { Beds } from './pages/beds';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Shell />}>
            <Route index element={<Overview />} />
            <Route path="patients" element={<Patients />} />
            <Route path="patients/:id" element={<PatientProfile />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="appointments/:id" element={<AppointmentDetail />} />
            <Route path="doctors" element={<Doctors />} />
            <Route path="admissions" element={<Admissions />} />
            <Route path="admissions/:id" element={<StayDetail />} />
            <Route path="beds" element={<Beds />} />
            <Route path="billing" element={<Admissions billing />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
