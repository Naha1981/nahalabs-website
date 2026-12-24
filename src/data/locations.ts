import { LocationData } from '../types';

export const LOCATIONS_DATA: Record<string, LocationData> = {
  johannesburg: {
    id: 'johannesburg',
    slug: 'johannesburg',
    city: 'Johannesburg',
    province: 'Gauteng',
    regionFocus: 'Sandton, Rosebank, Bryanston, CBD & Greater Johannesburg',
    metaTitle: 'Revenue Recovery for Johannesburg Businesses | NahaLabs',
    metaDescription: 'The money Johannesburg businesses lose between their systems - the unanswered enquiry, the unchecked invoice - found and fixed, starting with a free audit.',
    heroHeadline: 'INTELLIGENT SYSTEMS ENGINEERING IN JOHANNESBURG.',
    heroSubtext: 'From the corporate towers of Sandton to the freight yards of City Deep, money leaks in the gaps between your systems - the invoice nobody checked, the enquiry nobody answered. We build the system that closes those gaps.',
    districts: ['Sandton Financial District', 'Rosebank Commercial Hub', 'Bryanston Tech Corridor', 'City Deep Logistics Depot', 'Melrose Arch', 'Braamfontein Innovation Zone'],
    economicFocus: [
      'Financial Services & Risk Intelligence',
      'Freight, Warehousing & City Deep Logistics',
      'Commercial Real Estate & Property Underwriting',
      'Restaurant Revenue Recovery',
      'Cross-Enterprise ERP & Legacy System Integration'
    ],
    strategicContext: 'Johannesburg runs on high transaction volume and old software that does not talk to itself. That gap is where revenue leaks. We are a small, independent Johannesburg engineering desk: we diagnose the specific friction in your operation first, and we only build when the evidence says a system will pay for itself.',
    coreSolutions: [
      'RevUp WhatsApp booking system and enquiry handling for Johannesburg small businesses (from R499 a month, no setup fee)',
      'Flavourly Revenue Operating System for Johannesburg restaurants'
    ]
  },
  soweto: {
    id: 'soweto',
    slug: 'soweto',
    city: 'Soweto',
    province: 'Gauteng',
    regionFocus: 'Protea Glen, Vilakazi Street, Dobsonville, Orlando & Township Commercial Ecosystems',
    metaTitle: 'Intelligent Systems Engineering in Soweto | NahaLabs',
    metaDescription: 'Revenue recovery and intelligent systems engineered in Soweto - we find the money businesses lose between their systems, then build the fix.',
    heroHeadline: 'INTELLIGENT SYSTEMS ENGINEERING IN SOWETO.',
    heroSubtext: 'From the restaurants of Vilakazi Street to the retail corridors of Protea Glen, money leaks in the gaps between your systems - the weekend booking nobody confirmed, the supplier order nobody reconciled. We build the system that closes those gaps.',
    districts: ['Vilakazi Street Hospitality Belt', 'Protea Glen Commercial Node', 'Maponya Mall Precinct', 'Dobsonville Retail Corridor', 'Orlando West', 'Diepkloof Square'],
    economicFocus: [
      'Township Retail & Fast-Moving Consumer Goods',
      'Cultural & Destination Hospitality Revenue Systems',
      'WhatsApp-Native Ordering & Customer Loyalty Automation',
      'Creator Commerce & Community Merchant Distribution',
      'Cash Flow & Supplier Reconciliation Intelligence'
    ],
    strategicContext: 'Business in Soweto runs on WhatsApp, mobile payments and direct relationships. Desktop enterprise software was not built for that. We build inside the channels you already use, so a customer conversation can become a confirmed booking or a completed sale without extra staff watching a screen.',
    coreSolutions: [
      'Flavourly Guest & Booking Intelligence for Vilakazi Street restaurants',
      'Micro-Distribution and Route Optimization across Soweto logistics networks'
    ]
  },
  gauteng: {
    id: 'gauteng',
    slug: 'gauteng',
    city: 'Gauteng Province',
    province: 'Gauteng',
    regionFocus: 'Johannesburg, Pretoria, Centurion, Midrand, Ekurhuleni & Industrial Corridors',
    metaTitle: 'Intelligent Systems Engineering in Gauteng | NahaLabs',
    metaDescription: 'Revenue recovery and intelligent systems engineered across Gauteng - we find the money businesses lose between their systems, then build the fix.',
    heroHeadline: 'INTELLIGENT SYSTEMS ENGINEERING IN GAUTENG.',
    heroSubtext: 'From the freight sidings of Ekurhuleni to the research campuses of Pretoria, money leaks in the gaps between your systems - the container that sat a day too long, the compliance deadline nobody tracked. We build the system that closes those gaps.',
    districts: ['Pretoria Administrative & Research Hub', 'Centurion High-Tech Corridor', 'Midrand Distribution Axis', 'Ekurhuleni Manufacturing & Cargo Basin', 'Sandton / JHB Financial District', 'Vaal Triangle Heavy Industry'],
    economicFocus: [
      'Rail, Highway & Intermodal Freight Telemetry',
      'Public Sector & Regulatory Process Automation',
      'Mining Equipment Logistics & Siding Optimization',
      'Provincial FMCG Distribution & Warehousing',
      'Cross-Corridor Geospatial Decision Intelligence'
    ],
    strategicContext: 'Gauteng moves goods, money and paperwork at high volume across many organisations. When the records do not line up, the difference comes out of your margin. We diagnose where your information breaks down first, and we only build when the evidence says a system will pay for itself.',
    coreSolutions: [
      'RailWatch Corridor & Siding Intelligence for industrial rail operators',
      'CargoIQ Automated Rate Reconciliation for cross-provincial hauliers'
    ]
  },
  lesotho: {
    id: 'lesotho',
    slug: 'lesotho',
    city: 'Maseru & Lesotho',
    province: 'Kingdom of Lesotho',
    regionFocus: 'Maseru, Mafeteng, Leribe, Mohale’s Hoek & Southern African Cross-Border Trade',
    metaTitle: 'Intelligent Systems Engineering in Lesotho | NahaLabs',
    metaDescription: 'Revenue recovery and intelligent systems engineered in Lesotho - we find the money businesses lose between their systems, then build the fix.',
    heroHeadline: 'INTELLIGENT SYSTEMS ENGINEERING IN LESOTHO.',
    heroSubtext: 'From the border posts of Maseru to the factory floors of Thetsane, money leaks in the gaps between your systems - the consignment stuck over one wrong tariff code, the record nobody could verify. We build the system that closes those gaps.',
    districts: ['Maseru Central Business District', 'Peka & Maseru Border Crossings', 'Thetsane Industrial Area', 'Leribe Commercial Belt', 'Roma University & Research Node'],
    economicFocus: [
      'Cross-Border Customs & SACU Tariff Intelligence',
      'Textile & Light Industrial Manufacturing Workflow Automation',
      'Mobile-First Commerce & Ecocash / M-Pesa Integration',
      'Institutional Record Digitization & Verification',
      'Agri-Logistics & Mountain Corridor Route Optimization'
    ],
    strategicContext: 'Business in Lesotho runs at the intersection of SACU customs rules and mobile-first customers. We build for those realities: cross-border paperwork that checks itself before the border does, and systems that work on the connections people actually have.',
    coreSolutions: [
      'Mobile-first ordering and customer operations systems designed for 3G/4G connectivity',
      'Spatial risk mapping for mountain infrastructure and agricultural logistics'
    ],
    localCaseStudy: {
      context: 'Illustrative scenario: a supplier moving agricultural equipment between the Free State and Maseru loses days at the border because invoice line items do not match customs tariff classifications.',
      intervention: 'The proposed build: an automated customs-document tool that validates invoices against Lesotho revenue authority classifications before submission.',
      outcome: 'Designed to clear consignments on first submission and cut vehicle idle time at the border. A proposed outcome, not a client result.'
    }
  }
};
