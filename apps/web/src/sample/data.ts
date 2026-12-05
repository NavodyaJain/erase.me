// Made from the design boards by scripts/boards/web.mjs. Do not edit by hand.
// SAMPLE DATA: invented, fictional values and never the user's own. This is the one place they live. Each entry names the
// roadmap item whose real data replaces it. The proof pack (roadmap 7.1) has no values: its button does nothing yet.
export const SAMPLE = {
  "money": {
    "item": "2.1 (money)",
    "phone": {
      "subs": [
        {
          "initial": "S",
          "name": "Sample Meditation",
          "sub": "Renews Dec 4 · yearly",
          "price": "₹3,599",
          "unused": true,
          "border": "none"
        },
        {
          "initial": "S",
          "name": "Sample Language App",
          "sub": "UPI autopay · monthly",
          "price": "₹799",
          "unused": true,
          "border": "1px solid #EEF0F4"
        },
        {
          "initial": "S",
          "name": "Sample Streaming",
          "sub": "Renews Nov 29 · monthly",
          "price": "₹299",
          "unused": false,
          "border": "1px solid #EEF0F4"
        },
        {
          "initial": "S",
          "name": "Sample Cloud",
          "sub": "Renews Jan 12 · yearly",
          "price": "₹1,900",
          "unused": true,
          "border": "1px solid #EEF0F4"
        },
        {
          "initial": "S",
          "name": "Sample Fitness",
          "sub": "Renews Feb 2 · yearly",
          "price": "₹2,400",
          "unused": false,
          "border": "1px solid #EEF0F4"
        }
      ]
    },
    "desktop": {}
  },
  "exposure": {
    "item": "2.3 (risk) and 2.4 (Aadhaar map)",
    "phone": {
      "docs": [
        {
          "num": "8",
          "label": "Aadhaar",
          "border": "none"
        },
        {
          "num": "6",
          "label": "PAN",
          "border": "1px solid #E6E8EC"
        },
        {
          "num": "4",
          "label": "Selfie",
          "border": "1px solid #E6E8EC"
        }
      ],
      "rows": [
        {
          "isHeader": true,
          "isRow": false,
          "header": "Ask first",
          "border": "none"
        },
        {
          "isHeader": false,
          "isRow": true,
          "initial": "Q",
          "name": "Sample Loan App",
          "sub": "Loan app · last used 2022",
          "risk": "High risk",
          "fg": "#C62828",
          "bg": "#FDECEC",
          "btnBg": "#2F55F4",
          "btnFg": "#FFFFFF",
          "btnBorder": "none",
          "cta": "Request",
          "href": "/requests/review"
        },
        {
          "isHeader": false,
          "isRow": true,
          "initial": "P",
          "name": "Sample Wallet",
          "sub": "Wallet · last used 2021",
          "risk": "High risk",
          "fg": "#C62828",
          "bg": "#FDECEC",
          "btnBg": "#2F55F4",
          "btnFg": "#FFFFFF",
          "btnBorder": "none",
          "cta": "Request",
          "href": "/requests/review"
        },
        {
          "isHeader": false,
          "isRow": true,
          "initial": "T",
          "name": "Sample Broker",
          "sub": "Broker · last used 2023",
          "risk": "Medium",
          "fg": "#8A5A00",
          "bg": "#FFF3D6",
          "btnBg": "#EBF0FF",
          "btnFg": "#2F55F4",
          "btnBorder": "none",
          "cta": "Request",
          "href": "/requests/review"
        },
        {
          "isHeader": false,
          "isRow": true,
          "initial": "W",
          "name": "Sample Workspace",
          "sub": "Co-working · last used 2023",
          "risk": "Medium",
          "fg": "#8A5A00",
          "bg": "#FFF3D6",
          "btnBg": "#EBF0FF",
          "btnFg": "#2F55F4",
          "btnBorder": "none",
          "cta": "Request",
          "href": "/requests/review"
        },
        {
          "isHeader": true,
          "isRow": false,
          "header": "May need to keep records",
          "border": "none"
        },
        {
          "isHeader": false,
          "isRow": true,
          "initial": "H",
          "name": "Sample Bank",
          "sub": "Law requires records · active",
          "risk": "Must keep",
          "fg": "#5B6475",
          "bg": "#EEF0F4",
          "btnBg": "#FFFFFF",
          "btnFg": "#0B1220",
          "btnBorder": "1px solid #D5D9E0",
          "cta": "Learn why",
          "href": "/exposure"
        }
      ]
    },
    "desktop": {}
  },
  "aliases": {
    "item": "2C (aliases)",
    "phone": {
      "aliases": [
        {
          "initial": "S",
          "name": "Sample Tickets",
          "addr": "riya.sample-tickets@alias.example.com",
          "status": "May have leaked",
          "fg": "#C62828",
          "bg": "#FDECEC"
        },
        {
          "initial": "S",
          "name": "Sample Food",
          "addr": "riya.sample-food@alias.example.com",
          "status": "Watch",
          "fg": "#8A5A00",
          "bg": "#FFF3D6"
        },
        {
          "initial": "S",
          "name": "Sample Fitness",
          "addr": "riya.fittrack@alias.example.com",
          "status": "Clean",
          "fg": "#14733F",
          "bg": "#E6F4EC"
        },
        {
          "initial": "S",
          "name": "Sample Shop",
          "addr": "riya.sample-shop@alias.example.com",
          "status": "Clean",
          "fg": "#14733F",
          "bg": "#E6F4EC"
        }
      ]
    },
    "desktop": {}
  },
  "registry": {
    "item": "10.3 (registry)",
    "phone": {
      "cos": [
        {
          "rank": "1",
          "name": "Sample Shop",
          "sub": "Replies in 3 days · 41 requests",
          "rate": "94%",
          "pct": "94%",
          "fg": "#14733F",
          "border": "none"
        },
        {
          "rank": "2",
          "name": "Sample Wallet",
          "sub": "Replies in 6 days · 28 requests",
          "rate": "88%",
          "pct": "88%",
          "fg": "#14733F",
          "border": "1px solid #EEF0F4"
        },
        {
          "rank": "3",
          "name": "Sample Broker",
          "sub": "Replies in 12 days · 19 requests",
          "rate": "61%",
          "pct": "61%",
          "fg": "#8A5A00",
          "border": "1px solid #EEF0F4"
        },
        {
          "rank": "4",
          "name": "Sample Workspace",
          "sub": "Replies in 19 days · 14 requests",
          "rate": "43%",
          "pct": "43%",
          "fg": "#8A5A00",
          "border": "1px solid #EEF0F4"
        },
        {
          "rank": "5",
          "name": "Sample Loan App",
          "sub": "Often no reply · 33 requests",
          "rate": "18%",
          "pct": "18%",
          "fg": "#C62828",
          "border": "1px solid #EEF0F4"
        }
      ]
    },
    "desktop": {}
  },
  "contactVerified": {
    "item": "1.9 (contacts)",
    "phone": {},
    "desktop": {}
  },
  "contactNone": {
    "item": "1.9 and 3A.7 (no verified contact)",
    "phone": {},
    "desktop": {}
  },
  "contactSearching": {
    "item": "3A.1 (contact queue)",
    "phone": {},
    "desktop": {}
  },
  "contactAdd": {
    "item": "3A.7 (add a contact)",
    "phone": {},
    "desktop": {}
  },
  "contactStale": {
    "item": "3A.4 and 3A.8 (stale, report a wrong contact)",
    "phone": {},
    "desktop": {}
  }
} as const;

export const SAMPLE_OVERVIEW = {
  "item": "2.1 (amounts), 2.3 and 2.4 (documents), 2C (aliases)",
  "alias": {
    "title": "Sample Tickets may have shared your email",
    "sub": "Its alias got 3 spam emails",
    "cta": "View",
    "d": "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"
  },
  "subscriptions": [
    {
      "initial": "S",
      "name": "Sample Meditation",
      "renews": "Dec 4 · yearly",
      "status": "Looks unused",
      "price": "₹3,599",
      "bg": "#FFF3D6",
      "fg": "#8A5A00"
    },
    {
      "initial": "S",
      "name": "Sample Language App",
      "renews": "UPI autopay · monthly",
      "status": "Looks unused",
      "price": "₹799",
      "bg": "#FFF3D6",
      "fg": "#8A5A00"
    },
    {
      "initial": "S",
      "name": "Sample Streaming",
      "renews": "Nov 29 · monthly",
      "status": "In use",
      "price": "₹299",
      "bg": "#E6F4EC",
      "fg": "#14733F"
    },
    {
      "initial": "S",
      "name": "Sample Cloud",
      "renews": "Jan 12 · yearly",
      "status": "Looks unused",
      "price": "₹1,900",
      "bg": "#FFF3D6",
      "fg": "#8A5A00"
    },
    {
      "initial": "S",
      "name": "Sample Fitness",
      "renews": "Feb 2 · yearly",
      "status": "In use",
      "price": "₹2,400",
      "bg": "#E6F4EC",
      "fg": "#14733F"
    }
  ],
  "documents": [
    {
      "label": "Aadhaar",
      "count": "8",
      "pct": "100%",
      "color": "#C62828"
    },
    {
      "label": "PAN",
      "count": "6",
      "pct": "75%",
      "color": "#B8861B"
    },
    {
      "label": "Selfie",
      "count": "4",
      "pct": "50%",
      "color": "#2F55F4"
    }
  ]
} as const;
