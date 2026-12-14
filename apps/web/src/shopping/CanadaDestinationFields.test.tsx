import {render,screen} from '@testing-library/react';
import CanadaDestinationFields from './CanadaDestinationFields';

test('beta shipping excludes MB and SK while seller origins remain available',()=>{
    const props={value:{country:'CA' as const,province:'',postalCode:''},onChange:jest.fn()};
    const {rerender}=render(<CanadaDestinationFields {...props} shipping/>);
    expect(screen.getByRole('option',{name:/Manitoba/})).toBeDisabled();
    expect(screen.getByRole('option',{name:/Saskatchewan/})).toBeDisabled();
    expect(screen.getByRole('option',{name:'British Columbia'})).toBeEnabled();
    rerender(<CanadaDestinationFields {...props} origin/>);
    expect(screen.getByRole('option',{name:'Manitoba'})).toBeEnabled();
    expect(screen.getByRole('option',{name:'Saskatchewan'})).toBeEnabled();
});
