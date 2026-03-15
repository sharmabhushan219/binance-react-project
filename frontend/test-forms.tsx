import React from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import SymbolSelector from '../frontend/src/components/Forms/SymbolSelector';
import TimeframeSelector from '../frontend/src/components/Forms/TimeframeSelector';

const TestForms: React.FC = () => {
  return (
    <Formik
      initialValues={{ symbol: 'BTCUSDT', timeframe: '1m' }}
      onSubmit={(values) => console.log(values)}
    >
      <Form>
        <SymbolSelector name="symbol" />
        <TimeframeSelector name="timeframe" />
      </Form>
    </Formik>
  );
};

export default TestForms;