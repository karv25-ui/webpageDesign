import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import './Services.css';

const OPENING_STATEMENT =
  'Keep your moments kaptured with Kaptured Moment. Creating memories that last a lifetime, offering a variety of photography & videography to fit your needs.';

const GENERAL_NOTE =
  "Pricing isn't listed because every project is different. Anything on this page can be discussed, so reach out for a quote or to adjust the details.";

const CATEGORIES = [
  { id: 'photography', label: 'Photography' },
  { id: 'videography', label: 'Videography & Editing' },
  { id: 'events', label: 'Events & Weddings' },
  { id: 'commercial', label: 'Commercial & Professional' },
  { id: 'more', label: 'More' },
];

// ---- Shared wording, so a policy change is a one-line edit ----
const SESSION_LOCATIONS = [
  'Indoor or outdoor sessions available',
  'Indoor sessions are held in a studio or a location of your choice',
  'Outdoor sessions are held at a location of your choice. Providing a location is not included unless we agree to it in advance.',
];
const EXTRAS = 'Each additional hour, location, or outfit change is an additional cost';
const EDITED_IMAGES = 'Edited images delivered in high-resolution digital format';
const EDITED_VIDEOS = 'Edited videos delivered in high-resolution digital format';
const DEPOSIT = '50% deposit required';
const FINAL_PAYMENT = 'Final payment is required before or after the service is completed';

// ---- The services ----
// id becomes the page URL (/services/portraits). details = what's included,
// terms = deposit/payment (both optional). Leave details as [] and the detail
// page shows a "coming soon" note. contactOnly hides the Learn More button.
const SERVICES = [
  // ----- Photography -----
  {
    id: 'portraits',
    category: 'photography',
    title: 'Portraits',
    summary: 'One-on-one, couples, or two-person sessions, indoors or outdoors.',
    details: [
      'One person, a couple, or two people maximum',
      '2-hour minimum',
      'Up to 2 locations',
      'Up to 2 outfit changes',
      'Each additional person is an additional cost',
      EXTRAS,
      ...SESSION_LOCATIONS,
      `${EDITED_IMAGES}, with no limit on the number of edited images`,
      'Raw images may be available upon request',
    ],
  },
  {
    id: 'group-family',
    category: 'photography',
    title: 'Group & Family Photos',
    summary: 'Sessions for three or more people, from families to groups.',
    details: [
      'Three or more people',
      '2-hour minimum',
      'Up to 2 locations',
      'Up to 2 outfit changes',
      EXTRAS,
      ...SESSION_LOCATIONS,
      `${EDITED_IMAGES}, with no limit on the number of edited images`,
      'Raw images may be available upon request',
    ],
  },
  {
    id: 'brand',
    category: 'photography',
    title: 'Brand Photos',
    summary: 'Photos for businesses, influencers, and more.',
    details: [
      'For businesses, influencers, and more',
      '2-hour minimum',
      'Up to 2 locations',
      '3 outfit changes',
      EXTRAS,
      ...SESSION_LOCATIONS,
      `${EDITED_IMAGES}, with no limit on the number of edited images`,
      'Raw images may be available upon request',
    ],
  },
  {
    id: 'graduation',
    category: 'photography',
    title: 'Graduation Photos',
    summary: 'Graduation sessions for individuals and groups.',
    details: [
      'Available for individuals, groups, and more',
      '2-hour minimum',
      'Up to 2 locations',
      '2 outfit changes',
      'Indoor and outdoor sessions available',
      SESSION_LOCATIONS[1],
      SESSION_LOCATIONS[2],
      EDITED_IMAGES,
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },

  // ----- Videography & Editing -----
  {
    id: 'music-videos',
    category: 'videography',
    title: 'Music Videos',
    summary: 'Short or long form music videos, with promo videos available.',
    details: [
      'Short or long form music videos available',
      '2-location minimum',
      'Promo video for your music video available',
      EDITED_VIDEOS,
      'Raw footage may be available upon request',
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },
  {
    id: 'short-films',
    category: 'videography',
    title: 'Short Films',
    summary:
      'Short films, with a production team, equipment, and locations available if you need them.',
    details: [
      'Short films available',
      '2-location minimum',
      'You need a script or a clear idea of the film',
      'A production team can be provided',
      'Equipment can be provided',
      'A location can be provided',
      'Your budget is discussed before any services begin',
      EDITED_VIDEOS,
      'Raw footage may be available upon request',
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },
  {
    id: 'music-video-footage',
    category: 'videography',
    title: 'Music Video Footage Only',
    summary: 'Footage from your music video shoot, without editing.',
    details: ['Footage-only option available', 'Editing is not part of this service'],
  },
  {
    id: 'editing',
    category: 'videography',
    title: 'Editing Services',
    summary: 'Photo and video editing for the raw files you provide.',
    details: [
      'Available for both photography and videography',
      'You provide the raw footage or images',
      'Edited videos and images delivered in high-resolution digital format',
      'Pricing depends on the amount of footage or images to edit',
    ],
    terms: [DEPOSIT, 'Final payment is required before the editing is completed'],
  },
  {
    id: 'bts',
    category: 'videography',
    title: 'Behind the Scenes (BTS)',
    summary: 'Behind-the-scenes footage and photos from your shoot.',
    details: [
      'Available for both photography and videography services',
      'Edited videos and images delivered in high-resolution digital format',
      'Pricing depends on the amount of footage or images to edit',
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },
  {
    id: 'short-form',
    category: 'videography',
    title: 'Short Form Videos',
    summary: 'Short videos made for social media and similar platforms.',
    details: [
      '4-video minimum',
      'Each video runs 15 seconds to 1 minute',
      'Longer videos need to be discussed and cost extra',
      'No location minimum',
    ],
  },

  // ----- Events & Weddings -----
  {
    id: 'event-photography',
    category: 'events',
    title: 'Event Photography',
    summary: 'Coverage of your event, including candids, group shots, and the shots you request.',
    details: [
      '2-hour minimum',
      'Hourly rate',
      'Includes candid shots, group shots, and any specific shots you request',
      'You provide a shot list',
      EDITED_IMAGES,
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },
  {
    id: 'event-videography',
    category: 'events',
    title: 'Event Videography',
    summary: 'Video coverage of your event, including candids, group shots, and the shots you request.',
    details: [
      '2-hour minimum',
      'Hourly rate',
      'Includes candid shots, group shots, and any specific shots you request',
      'You provide a shot list',
      EDITED_VIDEOS,
    ],
    terms: [DEPOSIT, FINAL_PAYMENT],
  },
  {
    id: 'weddings',
    category: 'events',
    title: 'Weddings',
    summary: 'Wedding coverage tailored to your day. Reach out to talk through what you have in mind.',
    details: [],
  },

  // ----- Commercial & Professional -----
  {
    id: 'commercial',
    category: 'commercial',
    title: 'Commercial Photography',
    summary: 'Photography for businesses, products, and more.',
    details: ['Available for businesses, products, and more', '2-hour minimum'],
  },
  {
    id: 'real-estate',
    category: 'commercial',
    title: 'Real Estate',
    summary: 'Real estate photography. Reach out to talk through what you need.',
    details: [],
  },
  {
    id: 'headshots',
    category: 'commercial',
    title: 'Professional Headshots',
    summary: 'Headshots for individuals and businesses.',
    details: [
      'Available for individuals, businesses, and more',
      '1-hour minimum',
      'Up to 2 locations',
      '3 outfit changes',
      EXTRAS,
      ...SESSION_LOCATIONS,
    ],
    terms: [DEPOSIT],
  },

  // ----- More -----
  {
    id: 'other',
    category: 'more',
    title: 'Other Services',
    summary: 'Have something else in mind? Anything not listed here can be discussed. Just get in touch.',
    details: [],
    contactOnly: true,
  },
];

function ServiceCard({ service }) {
  return (
    <article className="svc-card">
      <h3 className="svc-card-title">{service.title}</h3>
      <p className="svc-card-summary">{service.summary}</p>
      <div className="svc-actions">
        {!service.contactOnly && (
          <Link
            to={`/services/${service.id}`}
            className="svc-btn svc-btn--ghost"
            aria-label={`Learn more about ${service.title}`}
          >
            Learn More
          </Link>
        )}
        <Link
          to="/contact"
          className="svc-btn svc-btn--solid"
          aria-label={`Contact us about ${service.title}`}
        >
          Contact Us
        </Link>
      </div>
    </article>
  );
}

function Services() {
  return (
    <div className="services">
      <section className="svc-intro">
        <p className="svc-eyebrow">What I Offer</p>
        <h1 className="svc-title">Services</h1>
        <p className="svc-opening">{OPENING_STATEMENT}</p>
        <p className="svc-note">{GENERAL_NOTE}</p>
      </section>

      {CATEGORIES.map((cat) => {
        const items = SERVICES.filter((s) => s.category === cat.id);
        if (items.length === 0) return null;
        return (
          <section className="svc-section" key={cat.id} aria-labelledby={`svc-cat-${cat.id}`}>
            <h2 id={`svc-cat-${cat.id}`} className="svc-heading">
              {cat.label}
            </h2>
            <div className="svc-grid">
              {items.map((s) => (
                <ServiceCard service={s} key={s.id} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---- Dedicated page for one service: /services/:serviceId ----
function ServiceDetail() {
  const { serviceId } = useParams();
  const service = SERVICES.find((s) => s.id === serviceId);
  const headingRef = useRef(null);

  // New page: start at the top and move focus to the heading, so keyboard
  // and screen-reader users land at the start of the new content.
  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, [serviceId]);

  if (!service) {
    return (
      <div className="services svc-detail">
        <h1 className="svc-title" ref={headingRef} tabIndex={-1}>
          Service not found
        </h1>
        <p className="svc-note">We couldn&rsquo;t find that service.</p>
        <Link to="/services" className="svc-btn svc-btn--ghost">
          Back to all services
        </Link>
      </div>
    );
  }

  const sameCategory = SERVICES.filter(
    (s) => s.category === service.category && s.id !== service.id
  );
  const others = SERVICES.filter(
    (s) => s.category !== service.category && s.id !== service.id
  );
  const related = [...sameCategory, ...others].slice(0, 3);

  return (
    <div className="services svc-detail">
      <Link to="/services" className="svc-back">
        &larr; All services
      </Link>

      <h1 className="svc-title" ref={headingRef} tabIndex={-1}>
        {service.title}
      </h1>
      <p className="svc-opening">{service.summary}</p>

      {service.details.length > 0 ? (
        <section className="svc-block">
          <h2 className="svc-heading">What&rsquo;s included</h2>
          <ul className="svc-list">
            {service.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="svc-note">
          Full details for this service are coming soon. Reach out and we can talk through what you need.
        </p>
      )}

      {service.terms?.length > 0 && (
        <section className="svc-block">
          <h2 className="svc-heading">Booking terms</h2>
          <ul className="svc-list">
            {service.terms.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="svc-note">{GENERAL_NOTE}</p>

      <div className="svc-actions svc-actions--detail">
        <Link to="/contact" className="svc-btn svc-btn--solid">
          Contact Us
        </Link>
        <Link to="/services" className="svc-btn svc-btn--ghost">
          Explore all services
        </Link>
      </div>

      <section className="svc-block svc-related">
        <h2 className="svc-heading">Explore more services</h2>
        <div className="svc-grid">
          {related.map((s) => (
            <ServiceCard service={s} key={s.id} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default Services;
export { ServiceDetail };

/* 
-- This is the Services component for the website/app. This will have a list of services offered by Kaptured Moment
The list will not contain prices. The list will contain descriptions of each service provided. Pricing can be discussed upon request/Contact.js

The services will be displayed clean and in an organized layout/manner. Each service will have a title, description of service and *a "Learn More" button that will take users to a dedicated page for the particular service,
where they can see more details about the service.

The service page will have a consistent design with the overall aesthetic of the website/app, and will include a clear call-to-action to encourage users to explore more services or contact Kaptured Moment for inquiries.

Each service will have *2 buttons*: "Learn More" & "Contact Us"/"Book Now" to encourage a call-to-action and make it easy for users to inquire about the service or book a session with Kaptured Moment.

Opening statement for the Services page:
"Keep your moments kaptured with Kaptured Moment. Creating memeories that last a lifetime, offering a variety of photography & videography to fit your needs."

Services include:
- Portraits (1 on 1, Couples, or 2 people maximum.)
*2 hour minimum for photography services. This can be discussed upon request/Contact.js*
*2 location maximum for photography services. This can be discussed upon request/Contact.js*
*2 outfit changes maximum for photography services. This can be discussed upon request/Contact.js*
*Each additional hour, location, or outfit change will be an additional cost. This can be discussed upon request/Contact.js*
*Each additional person will be an additional cost. This can be discussed upon request/Contact.js*
*Indoor or outdoor sessions available. This can be discussed upon request/Contact.js*
*Indoor sessions will be held in a studio or a location of your choice. This can be discussed upon request/Contact.js*
*Outdoor sessions will be held in a location of your choice. (Photographer can provide location if client absolutely cannot find one. Photogrpaher is NOT responsible for providing location unless discussed.) This can be discussed upon request/Contact.js*
*Raw images may be available upon request. This can be discussed upon request/Contact.js*
*Edited images will be delivered in high resolution digital format. There is no limit for the amount of edited images. This can be discussed upon request/Contact.js*

- Group Photos/Family Photos (3 or more people)
*2 hour minimum for photography services. This can be discussed upon request/Contact.js*
*2 location maximum for photography services. This can be discussed upon request/Contact.js*
*2 outfit changes maximum for photography services. This can be discussed upon request/Contact.js*
*Each additional hour, location, or outfit change will be an additional cost. This can be discussed upon request/Contact.js*
*Indoor or outdoor sessions available. This can be discussed upon request/Contact.js*
*Indoor sessions will be held in a studio or a location of your choice. This can be discussed upon request/Contact.js*
*Outdoor sessions will be held in a location of your choice. (Photographer can provide location if client absolutely cannot find one. Photogrpaher is NOT responsible for providing location unless discussed.) This can be discussed upon request/Contact.js*
*Raw images may be available* upon request. This can be discussed upon request/Contact.js*
*Edited images will be delivered in high resolution digital format. There is no limit for the amount of edited images. This can be discussed upon request/Contact.js*

- Brand Photos (for businesses, influencers, etc)
*2 hour minimum for photography services. This can be discussed upon request/Contact.js*
*2 location maximum for photography services. This can be discussed upon request/Contact.js*
*3 outfit changes for photography services. This can be discussed upon request/Contact.js*
*Each additional hour, location, or outfit change will be an additional cost. This can be discussed upon request/Contact.js*
*Indoor or outdoor sessions available. This can be discussed upon request/Contact.js*
*Indoor sessions will be held in a studio or a location of your choice. This can be discussed upon request/Contact.js*
*Outdoor sessions will be held in a location of your choice. (Photographer can provide location if client absolutely cannot find one. Photogrpaher is NOT responsible for providing location unless discussed.) This can be discussed upon request/Contact.js*
*Raw images may be available* upon request. This can be discussed upon request/Contact.js*
*Edited images will be delivered in high resolution digital format. There is no limit for the amount of edited images. This can be discussed upon request/Contact.js*

# Videography
- Music Videos
* Short or long form music videos available. This can be discussed upon request/Contact.js*
* 2 location minimum for videography services. This can be discussed upon request/Contact.js*
* Promo video for music videos available. This can be discussed upon request/Contact.js*
* Raw footage may be available upon request. This can be discussed upon request/Contact.js*
* Edited videos will be delivered in high resolution digital format. This can be discussed upon request/Contact.js*
* 50% deposit required for music video services. This can be discussed upon request/Contact.js*
* Final payment required before or after the music video services is completed. This can be discussed upon request/Contact.js*

- Short Films
* Short films available. This can be discussed upon request/Contact.js*
* 2 location minimum for videography services. This can be discussed upon request/Contact.js*
* Raw footage may be available upon request. This can be discussed upon request/Contact.js*
* Edited videos will be delivered in high resolution digital format. This can be discussed upon request/Contact.js*
* 50% deposit required for short film services. This can be discussed upon request/Contact.js*
* Final payment required before or after the short film services is completed. This can be discussed upon request/Contact.js*
* Must have a script or a clear idea of the short film. This can be discussed upon request/Contact.js*
* Kaptured Moment can provide a production team for the short film. This can be discussed upon request/Contact.js*
* Kaptured Moment can provide equipment for the short film. This can be discussed upon request/Contact.js*
* Kaptured Moment can provide a location for the short film. This can be discussed upon request/Contact.js*
* Budget must be discussed before any short film services are provided. This can be discussed upon request/Contact.js*

- Music Video Footage Only
* Only music video footage available. This can be discussed upon request/Contact.js*
* Not reliable for editing services. This can be discussed upon request/Contact.js*

- Editing Services
* Editing services available for both photography and videography. This can be discussed upon request/Contact.js*
* Raw footage or images must be provided for editing services. This can be discussed upon request/Contact.js*
* Edited videos or images will be delivered in high resolution digital format. This can be discussed upon request/Contact.js*
* Pricing for editing services will depend on the amount of footage or images to be edited. This can be discussed upon request/Contact.js*
* 50% deposit required for editing services. This can be discussed upon request/Contact.js*
* Final payment is required before the editing services are completed. This can be discussed upon request/Contact.js*

- BTS (Behind the Scenes) Footage
* BTS footage avaiilable for both photography and videography services. This can be discussed upon request/Contact.js*
* Editied videos and images will be delivered in high resolution digitial format. This can be discussed upon request/Contact.js*
* Pricing for BTS footage will depend on the amount of footage or images to be edited. This can be discussed upon request/Contact.js*
* 50% deposit required for BTS footage services. This can be discussed upon request/Contact.js*
* Final payment is required before or after the BTS footage services are completed. This can be discussed upon request/Contact.js*

- Short Form Videos (for social media, etc)
* Short form videos available for social media, etc. This can be discussed upon request/Contact.js*
* 4 short form videos minimum for short form video services. This can be discussed upon request/Contact.js*
* Video duration requirement is 15 seconds to 1 minute for short form video services. (Anything longer must be discussed & will amount to extra charges) This can be discussed upon request/Contact.js*
* No location minimum for short form video services. This can be discussed upon request/Contact.js*

# Event Photography & Videography
- Event Photography
* 2 hour minimum for event photography services. This can be discussed upon request/Contact.js*
* Service rate for event photography will be hourly. This can be discussed upon request/Contact.js*
* Edited images will be devlivered in high resolution digital format. This can be discussed upon request/Contact.js*
* 50% deposit required for event photography services. This can be discussed upon request/Contact.js*
* Final payment is required before or after the event photography services are completed. This can be discussed upon request/Contact.js*
* Event photography services will include candid shots, group shots, and any specific shots requested by the client. This can be discussed upon request/Contact.js*
* Client must provide a shot list for the event photography services. This can be discussed upon request/Contact.js*

- Event Videography
* 2 hour minimum for event videography services. This can be discussed upon request/Contact.js*
* Service rate for event videography will be hourly. This can be discussed upon request/Contact.js*
* Edited videos will be delivered in high resolution digital format. This can be discussed upon request/Contact.js*
* 50% deposit required for event videography services. This can be discussed upon request/Contact.js*
* Final payment is required before or after the event videography services are completed. This can be discussed upon request/Contact.js*
* Event videography services will include candid shots, group shots, and any specific shots requested by the client. This can be discussed upon request/Contact.js*
* Client must provide a shot list for the event videography services. This can be discussed upon request/Contact.js*


# Commercial Photography & Videography Services
- Commercial Photography
* Commercial photography services available for businesses, products, etc. This can be discussed upon request/Contact.js*
* 2 hour minimum for commercial photography services. This can be discussed upon request/Contact.js*

- Commercial
- Real Estate
- Weddings 
# Professional Headshots 
* 50% deposit required for professional headshot services. This can be discussed upon request/Contact.js*
 * Professional headshot services available for individuals, businesses, etc. This can be discussed upon request/Contact.js*
 * 1 hour minimum for professional headshot services. This can be discussed upon request/Contact.js*
 * 2 location maximum for professional headshot services. This can be discussed upon request/Contact.js*
 * 3 outfit changes for professional headshot services. This can be discussed upon request/Contact.js*
 * Each additional hour, location, or outfit change will be an additional cost. This can be discussed upon request/Contact.js*
 * Indoor or outdoor sessions available. This can be discussed upon request/Contact.js*
 * Indoor sessions will be held in a studio or a location of your choice. This can be discussed upon request/Contact.js*
 * Outdoor sessions will be held in a location of your choice. (Photographer can provide location if client absolutely cannot find one. Photogrpaher is NOT responsible for providing location unless discussed.) This can be discussed upon request/Contact.js*

# Graduation Photos
* Graduation photo services available for individuals, groups, etc. This can be discussed upon request/Contact.js*
* 2 hour minimum for graduation photo services. This can be discussed upon request/Contact.js*
* 2 location maximum for graduation photo services. This can be discussed upon request/Contact.js*
* 2 outfit changes for graduation photo services. This can be discussed upon request/Contact.js*
* Indoor & outdoor sessions available. This can be discussed upon request/Contact.js*
* Indoor sessions will be held in a studio or a location of your choice. This can be discussed upon request/Contact.js*
* Outdoor sessions will be held in a location of your choice. (Photographer can provide location if client absolutely cannot find one. Photogrpaher is NOT responsible for providing location unless discussed.) This can be discussed upon request/Contact.js*
* Edited images will be delivered in high resolution digital format. This can be discussed upon request/Contact.js*
* 50% deposit required for graduation photo services. This can be discussed upon request/Contact.js*
* Final payment is required before or after the graduation photo services are completed. This can be discussed upon request/Contact.js*


- Other Services (can be discussed upon request/Contact.js)
>>>>>>>>>>>>>>>>>>
* The learn more button should route to the dedicated page to showcase the proof of work for the particular service. 
for ex.( /services/portraits, /services/group-family, /services/brand, /services/graduation, /services/music-videos, /services/short-films, /services/music-video-footage, /services/editing, /services/bts, /services/short-form, /services/event-photography, /services/event-videography, /services/weddings, /services/commercial, /services/real-estate, /services/headshots, /services/other).
Portfolio will be made specifically to be able to route to the dedicated page for each service efficiently and effectively.
The dedicated page will have a consistent design with the overall aesthetic of the website/app, and will include a clear call-to-action to encourage users to explore more services or contact Kaptured Moment for inquiries.
 */
