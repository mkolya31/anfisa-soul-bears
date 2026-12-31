'use client';

import { TextField, useField, useFormFields } from '@payloadcms/ui';
import type { TextFieldClient } from 'payload';
import { suggest } from './address.ts';

const AddressInput = ({
  field,
  path,
  site,
}: {
  field: TextFieldClient;
  path: string;
  site: string;
}) => {
  const { value } = useField<string>({ path });
  const name = useFormFields(([fields]) => fields.name?.value);
  const slug =
    value || (typeof name === 'string' && name.trim() ? suggest(name) : '');
  return (
    <>
      <TextField
        field={{ ...field, admin: { ...field.admin, placeholder: slug } }}
        path={path}
      />
      {slug && (
        <p style={{ overflowWrap: 'anywhere' }}>
          {new URL('/bears/', site).href + slug + '/'}
        </p>
      )}
    </>
  );
};
export default AddressInput;
