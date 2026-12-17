(function () {
  let client;

  function initialize(settings) {
    if (!settings || !settings.url || !settings.anonKey) {
      throw new Error('Supabase project settings are missing.');
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase SDK did not load.');
    }
    client = window.supabase.createClient(settings.url, settings.anonKey);
  }

  async function submitTestimonial(review, photo) {
    if (!client) throw new Error('Supabase has not been initialized.');
    let avatarUrl = '';

    if (photo) {
      const extension = photo.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = 'reviews/' + crypto.randomUUID() + '.' + extension;
      const upload = await client.storage.from('wedding-media').upload(path, photo, {
        cacheControl: '3600',
        upsert: false
      });
      if (upload.error) throw upload.error;
      avatarUrl = client.storage.from('wedding-media').getPublicUrl(path).data.publicUrl;
    }

    const result = await client.from('testimonials').insert({
      car: review.car,
      date: review.date,
      text: review.text,
      names: review.names,
      venue: review.venue,
      rating: review.rating,
      source: 'web_portal',
      status: 'pending',
      avatar_url: avatarUrl
    });
    if (result.error) throw result.error;
  }

  window.luciferSupabase = { initialize, submitTestimonial };
}());
