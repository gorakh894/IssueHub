import { useState, useEffect } from 'react';
import { getSystemSettings, updateSystemSettings } from '../../services/settingsService';
import { getSlaPolicies, updateSlaPolicy, runSlaMonitorNow } from '../../services/slaService';
import LoadingSpinner from '../../components/LoadingSpinner';
import AnimatedCard from '../../components/animations/AnimatedCard';
import toast from 'react-hot-toast';
import { Settings, Clock, Play, Save } from 'lucide-react';

const SystemSettings = () => {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPriority, setSavingPriority] = useState(null);
  const [checkingSla, setCheckingSla] = useState(false);

  const [settings, setSettings] = useState({
    institutionName: 'IssueHub Campus',
    supportEmail: 'support@issuehub.edu',
    allowPublicRegistration: true,
    maxAttachmentsPerIssue: 5,
    slaMonitoringEnabled: true,
  });

  const [policies, setPolicies] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsRes, policiesRes] = await Promise.all([
        getSystemSettings(),
        getSlaPolicies(),
      ]);
      if (settingsRes.data) {
        setSettings({
          institutionName: settingsRes.data.institutionName || 'IssueHub Campus',
          supportEmail: settingsRes.data.supportEmail || 'support@issuehub.edu',
          allowPublicRegistration: Boolean(settingsRes.data.allowPublicRegistration),
          maxAttachmentsPerIssue: settingsRes.data.maxAttachmentsPerIssue || 5,
          slaMonitoringEnabled: Boolean(settingsRes.data.slaMonitoringEnabled),
        });
      }
      setPolicies(policiesRes.data || []);
    } catch (error) {
      console.error('Error loading system configuration:', error);
      toast.error('Failed to load system settings or SLA policies');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSystemSettings({
        ...settings,
        maxAttachmentsPerIssue: Number(settings.maxAttachmentsPerIssue) || 5,
      });
      toast.success('Platform settings saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save platform settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePolicyChange = (priority, field, value) => {
    setPolicies((prev) =>
      prev.map((policy) =>
        policy.priority === priority ? { ...policy, [field]: value } : policy
      )
    );
  };

  const handleSavePolicy = async (policy) => {
    setSavingPriority(policy.priority);
    try {
      await updateSlaPolicy(policy.priority, {
        responseHours: Number(policy.responseHours),
        resolutionHours: Number(policy.resolutionHours),
        warningThresholdPercent: Number(policy.warningThresholdPercent),
        autoEscalateOnBreach: Boolean(policy.autoEscalateOnBreach),
        isActive: Boolean(policy.isActive),
      });
      toast.success(`${policy.priority} SLA policy updated`);
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to update ${policy.priority} policy`);
    } finally {
      setSavingPriority(null);
    }
  };

  const handleRunSlaCheck = async () => {
    setCheckingSla(true);
    try {
      const res = await runSlaMonitorNow();
      const result = res.data || {};
      toast.success(
        `SLA Sweep: ${result.checkedIssues ?? 0} checked, ${result.warnedNow ?? 0} warnings, ${result.breachedNow ?? 0} breached, ${result.autoEscalated ?? 0} escalated`
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to run SLA check');
    } finally {
      setCheckingSla(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-80">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-8 h-8 text-primary-600" />
          <span>System Settings & SLA Policies</span>
        </h1>
        <p className="text-gray-600 mt-1">
          Configure campus-wide institutional settings, registration controls, and SLA deadlines
        </p>
      </div>

      {/* Platform Settings */}
      <AnimatedCard index={0}>
      <form onSubmit={handleSaveSettings} className="card space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Institutional Configuration</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Institution Name</label>
            <input
              type="text"
              value={settings.institutionName}
              onChange={(e) => setSettings((prev) => ({ ...prev, institutionName: e.target.value }))}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Support Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings((prev) => ({ ...prev, supportEmail: e.target.value }))}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Max Attachments Per Issue (1 - 10)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={settings.maxAttachmentsPerIssue}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, maxAttachmentsPerIssue: e.target.value }))
              }
              className="input"
            />
          </div>
          <div className="flex flex-col justify-center space-y-3 pt-2">
            <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowPublicRegistration}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, allowPublicRegistration: e.target.checked }))
                }
                className="rounded border-gray-300"
              />
              <span>Allow Public Student/Faculty Self-Registration</span>
            </label>
            <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.slaMonitoringEnabled}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, slaMonitoringEnabled: e.target.checked }))
                }
                className="rounded border-gray-300"
              />
              <span>Enable Automated SLA Monitoring & Breach Notifications</span>
            </label>
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="btn btn-primary flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
      </AnimatedCard>

      {/* SLA Policies */}
      <AnimatedCard index={1} className="card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              <span>SLA Policies by Priority</span>
            </h2>
            <p className="text-sm text-gray-500">
              Changes apply to newly created issues and active SLA monitor sweeps
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunSlaCheck}
            disabled={checkingSla}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>{checkingSla ? 'Checking...' : 'Run SLA Check Now'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Priority</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Response (hrs)</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Resolution (hrs)</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Warning (%)</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Auto-Escalate</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Active</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {policies.map((policy) => (
                <tr key={policy.priority}>
                  <td className="px-4 py-3 font-semibold text-gray-900">{policy.priority}</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={1}
                      value={policy.responseHours}
                      onChange={(e) =>
                        handlePolicyChange(policy.priority, 'responseHours', e.target.value)
                      }
                      className="input w-24"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={1}
                      value={policy.resolutionHours}
                      onChange={(e) =>
                        handlePolicyChange(policy.priority, 'resolutionHours', e.target.value)
                      }
                      className="input w-24"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={10}
                      max={99}
                      value={policy.warningThresholdPercent}
                      onChange={(e) =>
                        handlePolicyChange(policy.priority, 'warningThresholdPercent', e.target.value)
                      }
                      className="input w-24"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={Boolean(policy.autoEscalateOnBreach)}
                      onChange={(e) =>
                        handlePolicyChange(
                          policy.priority,
                          'autoEscalateOnBreach',
                          e.target.checked
                        )
                      }
                      className="rounded border-gray-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={Boolean(policy.isActive)}
                      onChange={(e) =>
                        handlePolicyChange(policy.priority, 'isActive', e.target.checked)
                      }
                      className="rounded border-gray-300"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSavePolicy(policy)}
                      disabled={savingPriority === policy.priority}
                      className="btn btn-primary text-xs"
                    >
                      {savingPriority === policy.priority ? 'Saving...' : 'Save'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AnimatedCard>
    </div>
  );
};

export default SystemSettings;
