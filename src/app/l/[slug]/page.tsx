import { db } from '@/lib/db'
import { notFound } from 'next/navigation'

const TRACKING_SCRIPT = `
<script>
(function(){
  var params = new URLSearchParams(location.search);
  var keys = ['fbclid','gclid','ttclid','utm_source','utm_medium','utm_campaign','utm_content','utm_term','sub1','sub2','sub3','sub4','sub5','sub6'];
  var hasTracking = keys.some(function(k){ return params.get(k); });
  if (!hasTracking) return;
  var slug = location.pathname.replace('/l/','').replace(/\//g,'');
  var base = '/api/tg/' + slug + '?' + params.toString();
  document.addEventListener('DOMContentLoaded', function(){
    document.querySelectorAll('a[href*="t.me"]').forEach(function(el){
      el.href = base + '&_orig=' + encodeURIComponent(el.href);
    });
  });
})();
</script>
`

export default async function LandingPublicPage({ params }: { params: { slug: string } }) {
  const landing = await db.landing.findUnique({
    where: { slug: params.slug },
    select: { html: true, theme: true, name: true },
  })

  if (!landing) notFound()

  if (!landing.html) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-sm opacity-50">—</p>
      </div>
    )
  }

  const htmlWithTracking = landing.html.includes('</head>')
    ? landing.html.replace('</head>', TRACKING_SCRIPT + '</head>')
    : TRACKING_SCRIPT + landing.html

  return (
    <div
      data-theme={landing.theme === 'auto' ? undefined : landing.theme}
      dangerouslySetInnerHTML={{ __html: htmlWithTracking }}
    />
  )
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const landing = await db.landing.findUnique({
    where: { slug: params.slug },
    select: { name: true },
  })
  return { title: landing?.name ?? 'Landing' }
}
