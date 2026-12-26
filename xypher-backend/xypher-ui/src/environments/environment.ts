export const environment = {
  // Opened on your own computer, the site uses your node. Anywhere else there is no public node,
  // so an empty address gives each visitor a demo chain. Put a node's address here to use that instead.
  apiUrl: location.hostname === 'localhost' ? 'http://localhost:3001' : ''
};
