import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import FarmForm from '../components/farms/FarmForm';
import { useAuth } from '../context/AuthContext';
import { createFarm, getApiErrorMessage, getApiFieldErrors } from '../services/api';

export default function AddFarmPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const defaultValues = {
    village: user?.village || '',
    district: user?.district || '',
    state: user?.state || '',
    pinCode: user?.pinCode || '',
    areaUnit: 'acre',
    irrigationAvailable: 'Available',
  };

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors({});
    try {
      const data = await createFarm(formData);
      navigate(`/farms/${data.farm._id}`, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to create farm.'));
      setServerFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Add New Farm"
      subtitle="Register a farm plot with location, acreage, soil type, and crop history"
    >
      <div className="agri-card mx-auto max-w-4xl p-6 sm:p-8">
        <FarmForm
          initialValues={defaultValues}
          submitLabel="Add Farm"
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          cancelTo="/farms"
          onSubmit={handleSubmit}
        />
      </div>
    </DashboardLayout>
  );
}
