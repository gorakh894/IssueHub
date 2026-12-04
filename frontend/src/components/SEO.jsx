import { Helmet } from 'react-helmet-async';

const SEO = ({
  title = 'IssueHub - Issue Tracking & Resolution Platform',
  description = 'Centralized issue tracking and facility management platform for modern workplaces. Report, track, and resolve issues efficiently.',
  keywords = 'issue tracking, facility management, ticket system, workplace issues, problem resolution',
  ogImage = '/og-image.png',
  ogType = 'website',
  noindex = false,
  canonical
}) => {
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://issuehub.example.com';
  const fullTitle = title.includes('IssueHub') ? title : `${title} | IssueHub`;
  const canonicalUrl = canonical || (typeof window !== 'undefined' ? window.location.href : siteUrl);
  const ogImageUrl = ogImage.startsWith('http') ? ogImage : `${siteUrl}${ogImage}`;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      
      {/* Canonical URL */}
      <link rel="canonical" href={canonicalUrl} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImageUrl} />
      <meta property="og:site_name" content="IssueHub" />
      
      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={ogImageUrl} />
      
      {/* Robots */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
};

export default SEO;
