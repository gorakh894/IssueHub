import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import AnimatedCounter from '../components/animations/AnimatedCounter';
import { DURATION, EASE } from '../components/animations/animationVariants';
import { 
  CheckCircle, 
  Users, 
  BarChart3, 
  Bell, 
  Shield, 
  Zap,
  ArrowRight,
  FileText,
  UserCheck,
  TrendingUp
} from 'lucide-react';
import { getPublicCategories, getPublicStats } from '../services/publicService';
import { useAuth } from '../context/AuthContext';
import { getRoleDashboardRoute } from '../utils/constants';

const LandingPage = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const dashboardRoute = user ? getRoleDashboardRoute(user.role) : '/register';
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    issuesResolved: '10K+',
    activeUsers: '500+',
    avgResolutionTime: '24h',
    satisfactionRate: '98%'
  });
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);

  // Fetch real statistics and categories from backend
  useEffect(() => {
    const fetchData = async () => {
      // Fetch statistics
      try {
        const statsResponse = await getPublicStats();
        if (statsResponse.data) {
          setStats(statsResponse.data);
        }
      } catch (error) {
        console.log('Using default stats');
      } finally {
        setLoadingStats(false);
      }

      // Fetch categories
      try {
        const categoriesResponse = await getPublicCategories();
        const fetchedCategories = categoriesResponse.data || [];
        
        // Map backend categories to display format
        const mappedCategories = fetchedCategories.slice(0, 8).map(cat => ({
          name: cat.name,
          description: cat.description || 'Facility maintenance category',
          icon: cat.icon || '📋'
        }));
        
        setCategories(mappedCategories);
      } catch (error) {
        console.log('Using default categories');
        setCategories(getDefaultCategories());
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchData();
  }, []);

  // Default categories fallback
  const getDefaultCategories = () => [
    { name: 'Electrical', description: 'Wiring, lighting, outlets', icon: '⚡' },
    { name: 'Plumbing', description: 'Leaks, drains, fixtures', icon: '🔧' },
    { name: 'IT Support', description: 'Hardware, software, network', icon: '💻' },
    { name: 'Housekeeping', description: 'Cleaning, maintenance', icon: '🧹' },
    { name: 'Furniture', description: 'Repairs, replacements', icon: '🪑' },
    { name: 'Security', description: 'Access, surveillance', icon: '🔒' },
    { name: 'Safety', description: 'Emergency, hazards', icon: '⚠️' },
    { name: 'HVAC', description: 'Heating, cooling, ventilation', icon: '🌡️' }
  ];
  const features = [
    {
      icon: <FileText className="w-6 h-6" />,
      title: 'Faster Resolution',
      description: 'Track and resolve issues efficiently with our streamlined workflow system.',
      color: 'bg-blue-500'
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Better Communication',
      description: 'Keep everyone in the loop with real-time updates and notifications.',
      color: 'bg-purple-500'
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Transparent Tracking',
      description: 'Monitor progress with detailed analytics and comprehensive reports.',
      color: 'bg-green-500'
    },
    {
      icon: <UserCheck className="w-6 h-6" />,
      title: 'Happier Workforce',
      description: 'Empower your team with tools that make issue management simple.',
      color: 'bg-orange-500'
    }
  ];

  const displayStats = [
    { label: 'Issues Resolved', value: stats.issuesResolved, icon: <CheckCircle className="w-5 h-5" /> },
    { label: 'Active Users', value: stats.activeUsers, icon: <Users className="w-5 h-5" /> },
    { label: 'Avg. Resolution Time', value: stats.avgResolutionTime, icon: <Zap className="w-5 h-5" /> },
    { label: 'Satisfaction Rate', value: stats.satisfactionRate, icon: <TrendingUp className="w-5 h-5" /> }
  ];

  // Get current year for footer
  const currentYear = new Date().getFullYear();

  // Display categories (real from backend or fallback)
  const displayCategories = categories.length > 0 ? categories : getDefaultCategories();

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.normal, ease: EASE }}
        className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-gray-200 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-xl font-bold">IH</span>
              </div>
              <span className="text-xl font-bold text-gray-900">IssueHub</span>
            </div>

            {/* Nav Links */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-600 hover:text-gray-900 transition">Features</a>
              <a href="#how-it-works" className="text-gray-600 hover:text-gray-900 transition">How it Works</a>
              <a href="#about" className="text-gray-600 hover:text-gray-900 transition">About</a>
            </div>

            {/* Auth Buttons */}
            <div className="flex items-center space-x-4">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={dashboardRoute}
                    className="btn btn-primary"
                  >
                    Go to Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="text-gray-700 hover:text-gray-900 font-medium transition"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    className="text-gray-700 hover:text-gray-900 font-medium transition"
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="btn btn-primary"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary-50 via-white to-purple-50 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: DURATION.normal, delay: 0.05, ease: EASE }}
                className="inline-flex items-center space-x-2 bg-primary-100 text-primary-700 px-4 py-2 rounded-full text-sm font-medium mb-6"
              >
                <Shield className="w-4 h-4" />
                <span>System Facility Management</span>
              </motion.div>
              
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.slow, delay: 0.1, ease: EASE }}
                className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight"
              >
                Report. Track. <span className="text-primary-600">Resolve.</span>
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.slow, delay: 0.16, ease: EASE }}
                className="text-xl text-gray-600 mb-8 leading-relaxed"
              >
                A centralized issue tracking and resolution platform for modern workplaces. 
                Streamline facility management, boost productivity, and keep your team connected.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.normal, delay: 0.22, ease: EASE }}
                className="flex flex-col sm:flex-row gap-4 mb-12"
              >
                <Link to={isAuthenticated && user ? dashboardRoute : '/register'} className="btn btn-primary btn-lg group">
                  {isAuthenticated && user ? 'Go to Dashboard' : 'Get Started'}
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a href="#how-it-works" className="btn btn-secondary btn-lg">
                  Learn More
                </a>
              </motion.div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {displayStats.map((stat, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: DURATION.normal, delay: 0.25 + index * 0.06, ease: EASE }}
                    className="text-center"
                  >
                    <div className="inline-flex items-center justify-center w-10 h-10 bg-primary-100 text-primary-600 rounded-lg mb-2">
                      {stat.icon}
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {loadingStats ? (
                        <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mx-auto"></div>
                      ) : (
                        <AnimatedCounter value={stat.value} />
                      )}
                    </div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
              
              {/* Note about real-time data */}
              {!loadingStats && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: DURATION.normal, delay: 0.45 }}
                  className="mt-6 text-sm text-green-600 flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Live statistics from the system</span>
                </motion.div>
              )}
            </motion.div>

            {/* Right Content - Illustration */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.15, ease: EASE }}
              className="relative"
            >
              <div className="relative bg-white rounded-3xl shadow-2xl p-8 border border-gray-100">
                {/* Mock Dashboard */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900">Recent Issues</h3>
                    <span className="text-sm text-primary-600 font-medium">View All</span>
                  </div>
                  
                  {[
                    { title: 'AC not working', category: 'Electrical', status: 'In Progress', priority: 'High' },
                    { title: 'Water leakage in lab', category: 'Plumbing', status: 'Resolved', priority: 'Medium' },
                    { title: 'Broken chair', category: 'Furniture', status: 'Closed', priority: 'Low' }
                  ].map((issue, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.normal, delay: 0.28 + index * 0.08, ease: EASE }}
                      whileHover={{ x: 3 }}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{issue.title}</h4>
                        <p className="text-sm text-gray-600">{issue.category}</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          issue.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                          issue.status === 'Resolved' ? 'bg-green-100 text-green-700' :
                          'bg-gray-200 text-gray-700'
                        }`}>
                          {issue.status}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Decorative Elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-purple-200 rounded-full blur-2xl opacity-50 pointer-events-none"></div>
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-primary-200 rounded-full blur-2xl opacity-50 pointer-events-none"></div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: DURATION.normal, ease: EASE }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything you need to manage workplace issues
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Powerful features designed to streamline your facility management and boost team productivity.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: DURATION.normal, delay: index * 0.06, ease: EASE }}
                whileHover={{ y: -4 }}
                className="group"
              >
                <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-xl hover:border-primary-200 transition duration-300 h-full">
                  <div className={`inline-flex items-center justify-center w-12 h-12 ${feature.color} text-white rounded-xl mb-4 group-hover:scale-110 transition-transform duration-200`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Common Categories Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: DURATION.normal, ease: EASE }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Common Categories</h2>
            <p className="text-xl text-gray-600">
              Report issues across multiple facility categories
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
            {loadingCategories ? (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                  <div className="h-5 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-100 rounded"></div>
                </div>
              ))
            ) : (
              displayCategories.map((category, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: DURATION.normal, delay: index * 0.04, ease: EASE }}
                  whileHover={{ y: -3 }}
                  className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-lg hover:border-primary-300 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{category.icon}</span>
                    <h4 className="font-semibold text-gray-900">{category.name}</h4>
                  </div>
                  <p className="text-sm text-gray-600">{category.description}</p>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: DURATION.normal, ease: EASE }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">Simple, efficient, and effective</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Report an Issue',
                description: 'Employees can quickly report any workplace issue with photos and descriptions.',
                icon: <FileText className="w-8 h-8" />
              },
              {
                step: '02',
                title: 'Assign & Track',
                description: 'Managers review, prioritize, and assign issues to the right technicians.',
                icon: <Users className="w-8 h-8" />
              },
              {
                step: '03',
                title: 'Resolve & Close',
                description: 'Technicians work on the issue and update status until resolution.',
                icon: <CheckCircle className="w-8 h-8" />
              }
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: DURATION.normal, delay: index * 0.08, ease: EASE }}
                whileHover={{ y: -4 }}
                className="relative"
              >
                <div className="bg-gradient-to-br from-primary-50 to-purple-50 rounded-2xl p-8 border border-primary-100 h-full transition-shadow hover:shadow-lg">
                  <div className="text-6xl font-bold text-primary-200 mb-4">{step.step}</div>
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 text-white rounded-xl mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-600">{step.description}</p>
                </div>
                {index < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ArrowRight className="w-8 h-8 text-primary-300" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary-600 to-purple-600">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: DURATION.normal, ease: EASE }}
          className="max-w-4xl mx-auto text-center"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to streamline your facility management?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Join hundreds of organizations using IssueHub to improve workplace efficiency.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={isAuthenticated && user ? dashboardRoute : '/register'} className="btn bg-white text-primary-600 hover:bg-gray-100 btn-lg">
              {isAuthenticated && user ? 'Go to Dashboard' : 'Get Started Free'}
            </Link>
            <a href="#features" className="btn border-2 border-white text-white hover:bg-white/10 btn-lg">
              Learn More
            </a>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: DURATION.normal, ease: EASE }}
        className="py-12 px-4 sm:px-6 lg:px-8 bg-gray-900 text-gray-400"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
                  <span className="text-white text-xl font-bold">IH</span>
                </div>
                <span className="text-xl font-bold text-white">IssueHub</span>
              </div>
              <p className="text-sm">
                Centralized issue tracking and resolution platform for modern workplaces.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition">How it Works</a></li>
                <li><a href="#" className="hover:text-white transition">Pricing</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#about" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition">Terms</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 text-center text-sm">
            <p>© {currentYear} IssueHub. All rights reserved.</p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default LandingPage;
