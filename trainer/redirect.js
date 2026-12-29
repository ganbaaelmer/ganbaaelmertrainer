// Old links looked like /trainer/?id=my-game
const id = new URLSearchParams(location.search).get('id') || ''; location.replace(/^[a-z0-9-]+$/.test(id) ? `/trainers/${id}/` : '/#games');
