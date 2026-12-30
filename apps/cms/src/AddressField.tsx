import type { TextFieldServerComponent } from 'payload';
import AddressInput from './AddressInput.tsx';

const AddressField: TextFieldServerComponent = ({ clientField, path }) => (
  <AddressInput
    field={{ ...clientField, type: 'text' }}
    path={path}
    site={process.env.STOREFRONT_URL || 'http://localhost:8080'}
  />
);
export default AddressField;
