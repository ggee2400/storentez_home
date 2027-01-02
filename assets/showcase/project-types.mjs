export const aiProject = {slug:'ai',title:'AI-powered solutions',detail:'AI agents, automation, knowledge systems, predictive analytics, computer vision and AI-first applications.'};

export const projects = [
  {
    "slug": "school",
    "title": "School management systems",
    "detail": "Timetables, attendance and student records."
  },
  {
    "slug": "marketplace",
    "title": "Multi-vendor marketplaces",
    "detail": "Seller onboarding, listing reviews and payouts."
  },
  {
    "slug": "crypto",
    "title": "Crypto platforms",
    "detail": "Wallets, trading workflows and portfolio exposure."
  },
  {
    "slug": "payments",
    "title": "Payment gateways",
    "detail": "Merchant checkout, settlements and payout reconciliation."
  },
  {
    "slug": "forex",
    "title": "Forex platforms",
    "detail": "Currency charts, order tickets and account risk."
  },
  {
    "slug": "commerce",
    "title": "WooCommerce stores",
    "detail": "Storefronts, fulfillment and inventory workflows."
  },
  {
    "slug": "logistics",
    "title": "Logistics & dispatch",
    "detail": "Driver assignments, live routes and deliveries."
  },
  {
    "slug": "crm",
    "title": "Sales CRM systems",
    "detail": "Deal pipelines, contacts and follow-ups."
  },
  {
    "slug": "health",
    "title": "Clinic booking systems",
    "detail": "Appointments, room schedules and patient check-in."
  },
  {
    "slug": "inventory",
    "title": "Inventory management",
    "detail": "Stock control, receiving and reorders."
  },
  aiProject
];



export function projectDescription(search) {
  const slug = new URLSearchParams(search).get('project');
  const project = projects.find(item => item.slug === slug);
  if (!project) return '';

  return [
    "Hi Storentez, I'd like to discuss a project.",
    `Project type: ${project.title}`,
    `Areas of interest: ${project.detail}`,
    'Additional requirements:',
  ].join('\n\n');
}

