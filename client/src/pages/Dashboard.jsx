import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI, analyticsAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  UserGroupIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Analytics data for charts
  const [participantsData, setParticipantsData] = useState([]);
  const [alumniGrowth, setAlumniGrowth] = useState([]);
  const [participationTrends, setParticipationTrends] = useState([]);
  const [mostActiveAlumni, setMostActiveAlumni] = useState([]);

  useEffect(() => {
    fetchDashboardData();
    fetchAnalytics();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await dashboardAPI.getMetrics();
      setMetrics(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const params = { startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] };

      const [participantsRes, growthRes, trendsRes, activeRes] = await Promise.all([
        analyticsAPI.getParticipantsPerEvent(params),
        analyticsAPI.getAlumniGrowth(params),
        analyticsAPI.getParticipationTrends(params),
        analyticsAPI.getMostActiveAlumni({ ...params, limit: 10 })
      ]);

      setParticipantsData(participantsRes.data.data || []);
      setAlumniGrowth(growthRes.data.data || []);
      setParticipationTrends(trendsRes.data.data || []);
      setMostActiveAlumni(activeRes.data.data || []);
    } catch (error) {
      console.error('Analytics error:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to Data Doves Alumni Management System</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          icon={UserGroupIcon}
          title="Total Alumni"
          value={metrics?.metrics.totalAlumni || 0}
          subtitle={`${metrics?.metrics.activeAlumni || 0} active`}
          color="bg-blue-500"
        />
        <MetricCard
          icon={CalendarDaysIcon}
          title="Total Events"
          value={metrics?.metrics.totalEvents || 0}
          subtitle={`${metrics?.metrics.upcomingEventsCount || 0} upcoming`}
          color="bg-green-500"
        />
        <MetricCard
          icon={DocumentTextIcon}
          title="Total Surveys"
          value={metrics?.metrics.totalSurveys || 0}
          subtitle="Active surveys"
          color="bg-purple-500"
        />
        <MetricCard
          icon={ExclamationTriangleIcon}
          title="Inactive Alumni"
          value={metrics?.metrics.inactiveAlumni || 0}
          subtitle="Not contacted in 1+ year"
          color="bg-orange-500"
        />
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Alumni Growth Line Chart */}
        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📈 Alumni Growth Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={alumniGrowth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} name="Total Alumni" />
              <Line type="monotone" dataKey="newAlumni" stroke="#10b981" strokeWidth={2} name="New Alumni" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Participants Per Event Bar Chart */}
        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Participants Per Event</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={participantsData.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="eventName" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="participantCount" fill="#3b82f6" name="Participants" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Participation Trends Line Chart */}
        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📉 Monthly Participation Trends</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={participationTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="avgParticipants" stroke="#8b5cf6" strokeWidth={2} name="Avg Participants" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Most Active Alumni Leaderboard Chart */}
        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🏆 Top 10 Most Active Alumni</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={mostActiveAlumni.slice(0, 10)} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="fullName" type="category" width={150} />
              <Tooltip />
              <Legend />
              <Bar dataKey="totalActivity" fill="#f59e0b" name="Activity Score" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Events */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
          {metrics?.upcomingEvents && metrics.upcomingEvents.length > 0 ? (
            <div className="space-y-3">
              {metrics.upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="font-medium text-gray-900">{event.name}</div>
                  <div className="text-sm text-gray-600">
                    {new Date(event.startDate).toLocaleDateString()} •{' '}
                    {event._count.participants} participants
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No upcoming events</p>
          )}
        </div>

        {/* Pending Todos */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pending Tasks</h2>
          {metrics?.pendingTodos && metrics.pendingTodos.length > 0 ? (
            <div className="space-y-3">
              {metrics.pendingTodos.map((todo) => (
                <div key={todo.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{todo.title}</div>
                      {todo.dueDate && (
                        <div className="text-sm text-gray-600">
                          Due: {new Date(todo.dueDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <span className={`badge badge-${getPriorityColor(todo.priority)}`}>
                      {todo.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No pending tasks</p>
          )}
          <Link
            to="/todos"
            className="block text-center text-primary-600 hover:text-primary-700 font-medium mt-4"
          >
            View all tasks →
          </Link>
        </div>
      </div>

      {/* Survey Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Active Surveys */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <ClipboardDocumentListIcon className="w-6 h-6 text-purple-600" />
            Active Surveys
          </h2>
          {metrics?.activeSurveys && metrics.activeSurveys.length > 0 ? (
            <div className="space-y-3">
              {metrics.activeSurveys.map((survey) => (
                <Link
                  key={survey.id}
                  to={`/surveys/${survey.id}/builder`}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="font-medium text-gray-900">{survey.title}</div>
                  <div className="text-sm text-gray-600">
                    {survey._count.questions} questions • {survey._count.responses} responses
                  </div>
                  {survey.event && (
                    <div className="text-xs text-gray-500 mt-1">
                      Linked to: {survey.event.name}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No active surveys</p>
          )}
          <Link
            to="/surveys"
            className="block text-center text-primary-600 hover:text-primary-700 font-medium mt-4"
          >
            View all surveys →
          </Link>
        </div>

        {/* Recent Survey Responses */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Survey Responses</h2>
          {metrics?.recentSurveyResponses && metrics.recentSurveyResponses.length > 0 ? (
            <div className="space-y-3">
              {metrics.recentSurveyResponses.slice(0, 5).map((response) => (
                <Link
                  key={response.id}
                  to={`/surveys/${response.survey.id}/responses`}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="font-medium text-gray-900">{response.survey.title}</div>
                  <div className="text-sm text-gray-600">
                    {response.alumni ? response.alumni.fullName : 'Anonymous'} •{' '}
                    {response._count.answers} answers •{' '}
                    {new Date(response.submittedAt).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No recent responses</p>
          )}
        </div>
      </div>

      {/* Most Active Alumni */}
      {metrics?.mostActiveAlumni && metrics.mostActiveAlumni.length > 0 && (
        <div className="card mt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Most Active Alumni (Past Year)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metrics.mostActiveAlumni.slice(0, 6).map((alumni) => (
              <Link
                key={alumni.id}
                to={`/alumni/${alumni.id}`}
                className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="font-medium text-gray-900">{alumni.fullName}</div>
                <div className="text-sm text-gray-600">
                  {alumni._count.eventParticipations} events •{' '}
                  {alumni._count.surveyResponses} surveys
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const MetricCard = ({ icon: Icon, title, value, subtitle, color }) => {
  return (
    <div className="card">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
          <Icon className={`w-8 h-8 ${color.replace('bg-', 'text-')}`} />
        </div>
        <div className="ml-4">
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>
    </div>
  );
};

const getPriorityColor = (priority) => {
  switch (priority) {
    case 'URGENT':
      return 'danger';
    case 'HIGH':
      return 'warning';
    case 'MEDIUM':
      return 'primary';
    case 'LOW':
      return 'gray';
    default:
      return 'gray';
  }
};

export default Dashboard;
